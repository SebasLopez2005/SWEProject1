// Live check against the hosted Supabase project (opt-in: LIVE_SUPABASE=1 with the public URL
// and publishable key in .env). Runs the same supabase-js calls as SupabaseGateway: sign-up,
// apply_mutation, the change feed, owner isolation and revoked direct writes. Test accounts use
// the reserved example.test domain.
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { op } from './helpers';

const live = process.env.LIVE_SUPABASE === '1';
const env = live
  ? Object.fromEntries(
      readFileSync(join(__dirname, '../../.env'), 'utf8')
        .split('\n')
        .filter((l) => l.includes('='))
        .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]),
    )
  : {};

async function signedIn() {
  const client = createClient(env.EXPO_PUBLIC_SUPABASE_URL, env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } });
  const { data, error } = await client.auth.signUp({ email: `live-${randomUUID().slice(0, 8)}@example.test`, password: `pw-${randomUUID()}` });
  expect(error).toBeNull();
  expect(data.session).not.toBeNull();
  return client;
}

describe.skipIf(!live)('live Supabase project', () => {
  it('applies, deduplicates and feeds a mutation; isolates owners; refuses direct writes', async () => {
    const a = await signedIn();
    const b = await signedIn();
    const o = op({ aggregateType: 'goal', payload: { exerciseId: 'ex-bench', targetLoadTenths: 1000, targetUnit: 'kg', minReps: 5, deadline: null } });
    expect((await a.rpc('apply_mutation', { op: o })).data).toEqual({ status: 'applied', revision: 1 });
    expect((await a.rpc('apply_mutation', { op: o })).data).toEqual({ status: 'duplicate', revision: 1 });
    expect((await a.rpc('apply_mutation', { op: { ...o, operationId: randomUUID() } })).data).toMatchObject({ status: 'conflict', kind: 'revision', revision: 1 });
    expect((await a.rpc('apply_mutation', { op: op({ aggregateType: 'nutrition' as never }) })).data).toEqual({ status: 'rejected', reason: 'unknown_type' });
    const feedA = await a.rpc('pull_changes', { after_seq: 0, max_rows: 200 });
    expect(feedA.data).toHaveLength(1);
    expect(feedA.data[0]).toMatchObject({ aggregate_type: 'goal', aggregate_id: o.aggregateId, revision: 1 });
    expect((await b.rpc('pull_changes', { after_seq: 0, max_rows: 200 })).data).toEqual([]);
    expect((await b.from('sync_record').select('*')).data).toEqual([]);
    const direct = await a.from('sync_record').insert({ owner_id: randomUUID(), aggregate_type: 'goal', aggregate_id: 'x', revision: 1, payload: {} });
    expect(direct.error).not.toBeNull();
    const anon = createClient(env.EXPO_PUBLIC_SUPABASE_URL, env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } });
    expect((await anon.rpc('apply_mutation', { op: op() })).error).not.toBeNull();
  }, 30000);
});
