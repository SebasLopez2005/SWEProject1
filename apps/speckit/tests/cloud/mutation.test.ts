// T108 — apply_mutation rules in real Postgres (FR-208, FR-209, SC-202, contracts rules 1–6).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startCloud, type Cloud } from './pgliteHarness';
import { apply, op, pull, userA } from './helpers';

let cloud: Cloud;
beforeAll(async () => {
  cloud = await startCloud();
  await cloud.addUser(userA);
});
afterAll(() => cloud.close());

describe('apply_mutation', () => {
  it('applies a new record at revision 1 and records it in the feed', async () => {
    const o = op();
    expect(await apply(cloud, userA, o)).toEqual({ status: 'applied', revision: 1 });
    const feed = await pull(cloud, userA);
    expect(feed.at(-1)).toMatchObject({ aggregateId: o.aggregateId, revision: 1, deleted: false });
  });

  it('returns the original receipt for a retried operation, without a second write (SC-202)', async () => {
    const o = op();
    await apply(cloud, userA, o);
    const before = (await pull(cloud, userA)).length;
    for (let i = 0; i < 3; i++) expect(await apply(cloud, userA, o)).toEqual({ status: 'duplicate', revision: 1 });
    expect((await pull(cloud, userA)).length).toBe(before);
  });

  it('rejects the same operation id with a different payload', async () => {
    const o = op();
    await apply(cloud, userA, o);
    expect(await apply(cloud, userA, { ...o, payload: { name: 'Other', items: [] } })).toEqual({ status: 'rejected', reason: 'operation_reused' });
  });

  it('reports a revision conflict with the cloud snapshot', async () => {
    const o = op();
    await apply(cloud, userA, o);
    const stale = op({ aggregateId: o.aggregateId, baseRevision: 0, payload: { name: 'Phone B', items: [] } });
    expect(await apply(cloud, userA, stale)).toEqual({ status: 'conflict', kind: 'revision', revision: 1, payload: o.payload, deleted: false });
    const next = op({ aggregateId: o.aggregateId, baseRevision: 1, payload: { name: 'Renamed', items: [] } });
    expect(await apply(cloud, userA, next)).toEqual({ status: 'applied', revision: 2 });
  });

  it('allows one active workout per account and reports a second as an active conflict', async () => {
    const day = '2026-11-30';
    const first = op({ aggregateType: 'workout', payload: { workoutDate: day, state: 'active', entries: [] } });
    expect((await apply(cloud, userA, first)).status).toBe('applied');
    const second = op({ aggregateType: 'workout', payload: { workoutDate: day, state: 'active', entries: [] } });
    expect(await apply(cloud, userA, second)).toMatchObject({ status: 'conflict', kind: 'active' });
    const finish = op({ aggregateType: 'workout', aggregateId: first.aggregateId, baseRevision: 1, payload: { workoutDate: day, state: 'finished', entries: [] } });
    expect((await apply(cloud, userA, finish)).status).toBe('applied');
  });

  it('rejects a workout dated after today in the declared timezone', async () => {
    const future = op({ aggregateType: 'workout', timezone: 'Pacific/Kiritimati', payload: { workoutDate: '2999-01-01', state: 'finished', entries: [] } });
    expect(await apply(cloud, userA, future)).toEqual({ status: 'rejected', reason: 'future_date' });
  });

  it('rejects unknown types, unsupported schema versions and non-object payloads', async () => {
    expect(await apply(cloud, userA, op({ aggregateType: 'nutrition' as never }))).toEqual({ status: 'rejected', reason: 'unknown_type' });
    expect(await apply(cloud, userA, op({ schemaVersion: 2 }))).toEqual({ status: 'rejected', reason: 'unsupported_schema' });
    expect(await apply(cloud, userA, op({ payload: [] as never }))).toEqual({ status: 'rejected', reason: 'invalid_payload' });
  });

  it('records a deletion as a tombstone in the feed', async () => {
    const o = op();
    await apply(cloud, userA, o);
    expect(await apply(cloud, userA, op({ aggregateId: o.aggregateId, baseRevision: 1, payload: { deleted: true } }))).toEqual({ status: 'applied', revision: 2 });
    expect((await pull(cloud, userA)).at(-1)).toMatchObject({ aggregateId: o.aggregateId, deleted: true, payload: null });
  });

  it('refuses unauthenticated callers', async () => {
    await expect(apply(cloud, null, op())).rejects.toThrow();
  });
});
