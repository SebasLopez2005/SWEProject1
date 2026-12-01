// T109 — owner isolation and revoked writes (FR-218, SC-203).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startCloud, type Cloud } from './pgliteHarness';
import { apply, op, pull, userA, userB } from './helpers';

let cloud: Cloud;
beforeAll(async () => {
  cloud = await startCloud();
  await cloud.addUser(userA);
  await cloud.addUser(userB);
});
afterAll(() => cloud.close());

describe('isolation', () => {
  it("lets user B read none of user A's records, receipts or feed (SC-203)", async () => {
    const o = op();
    await apply(cloud, userA, o);
    const counts = await cloud.as(userB, async (db) => ({
      records: (await db.query<{ n: number }>('select count(*)::int as n from public.sync_record')).rows[0].n,
      receipts: (await db.query<{ n: number }>('select count(*)::int as n from public.sync_receipt')).rows[0].n,
      changes: (await db.query<{ n: number }>('select count(*)::int as n from public.sync_change')).rows[0].n,
    }));
    expect(counts).toEqual({ records: 0, receipts: 0, changes: 0 });
    expect(await pull(cloud, userB)).toEqual([]);
    expect((await pull(cloud, userA)).length).toBeGreaterThan(0);
  });

  it("does not let user B overwrite user A's record through the function", async () => {
    const o = op();
    await apply(cloud, userA, o);
    // Same aggregate id under B creates B's own record; A's stays at revision 1.
    expect(await apply(cloud, userB, op({ aggregateId: o.aggregateId }))).toEqual({ status: 'applied', revision: 1 });
    const a = await cloud.as(userA, (db) => db.query<{ revision: number }>('select revision from public.sync_record where aggregate_id = $1', [o.aggregateId]));
    expect(a.rows).toEqual([{ revision: 1 }]);
  });

  it('denies direct inserts, updates and deletes to app roles (FR-218)', async () => {
    await expect(
      cloud.as(userA, (db) => db.query(`insert into public.sync_record (owner_id, aggregate_type, aggregate_id, revision, payload) values ($1, 'routine', 'x', 1, '{}')`, [userA])),
    ).rejects.toThrow(/permission denied/);
    await expect(cloud.as(userA, (db) => db.query('update public.sync_record set revision = 99'))).rejects.toThrow(/permission denied/);
    await expect(cloud.as(userA, (db) => db.query('delete from public.sync_change'))).rejects.toThrow(/permission denied/);
  });

  it('denies anonymous callers the functions', async () => {
    await expect(cloud.as(null, (db) => db.query('select * from public.pull_changes(0, 10)'))).rejects.toThrow(/permission denied/);
  });
});
