// T110 — FakeGateway and the SQL (through PgliteGateway) must give the same answers
// (contracts/sync-gateway.md rules 1–7).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { FakeGateway } from '../../src/sync/fakeGateway';
import type { SyncGateway } from '../../src/sync/gateway';
import { startCloud, type Cloud } from '../cloud/pgliteHarness';
import { op } from '../cloud/helpers';
import { PgliteGateway } from './pgliteGateway';

let cloud: Cloud;
beforeAll(async () => {
  cloud = await startCloud();
});
afterAll(() => cloud.close());

const impls: [string, () => SyncGateway][] = [
  ['FakeGateway', () => new FakeGateway()],
  ['PgliteGateway', () => new PgliteGateway(cloud)],
];

describe.each(impls)('%s', (name, make) => {
  async function session() {
    const g = make();
    await g.signUp(`${name}-${Math.random()}@example.test`.toLowerCase(), 'password1');
    return g;
  }

  it('applies, deduplicates and rejects reuse identically', async () => {
    const g = await session();
    const o = op();
    expect(await g.applyMutation(o)).toEqual({ status: 'applied', revision: 1 });
    expect(await g.applyMutation(o)).toEqual({ status: 'duplicate', revision: 1 });
    expect(await g.applyMutation({ ...o, payload: { name: 'x', items: [] } })).toEqual({ status: 'rejected', reason: 'operation_reused' });
  });

  it('reports revision and active conflicts identically', async () => {
    const g = await session();
    const o = op();
    await g.applyMutation(o);
    expect(await g.applyMutation(op({ aggregateId: o.aggregateId }))).toEqual({ status: 'conflict', kind: 'revision', revision: 1, payload: o.payload, deleted: false });
    const w = { workoutDate: '2026-11-30', state: 'active', entries: [] };
    await g.applyMutation(op({ aggregateType: 'workout', payload: w }));
    expect(await g.applyMutation(op({ aggregateType: 'workout', payload: w }))).toMatchObject({ status: 'conflict', kind: 'active' });
  });

  it('rejects future dates, unknown types and bad schema identically', async () => {
    const g = await session();
    expect(await g.applyMutation(op({ aggregateType: 'workout', payload: { workoutDate: '2999-01-01', state: 'finished' } }))).toEqual({ status: 'rejected', reason: 'future_date' });
    expect(await g.applyMutation(op({ aggregateType: 'nutrition' as never }))).toEqual({ status: 'rejected', reason: 'unknown_type' });
    expect(await g.applyMutation(op({ schemaVersion: 3 }))).toEqual({ status: 'rejected', reason: 'unsupported_schema' });
  });

  it('pages the feed in order with tombstones', async () => {
    const g = await session();
    const a = op();
    await g.applyMutation(a);
    await g.applyMutation(op({ aggregateId: a.aggregateId, baseRevision: 1, payload: { deleted: true } }));
    const first = await g.pullChanges(0, 1);
    expect(first.changes).toHaveLength(1);
    const rest = await g.pullChanges(first.lastSeq, 10);
    expect(rest.changes.map((c) => [c.revision, c.deleted, c.payload])).toEqual([[2, true, null]]);
  });
});
