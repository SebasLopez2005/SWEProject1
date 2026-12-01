// T403 — the P5 cloud migration accepts goals and bodyweight readings (FR-505, research R38).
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

describe('P5 record types', () => {
  it('applies a goal and a bodyweight reading and feeds them to their owner only', async () => {
    const g = op({ aggregateType: 'goal', payload: { exerciseId: 'ex-bench', targetLoadTenths: 2250, targetUnit: 'lb', minReps: 5, deadline: null } });
    const b = op({ aggregateType: 'bodyweight', payload: { date: '2026-11-30', loadTenths: 800, unit: 'kg' } });
    expect(await apply(cloud, userA, g)).toEqual({ status: 'applied', revision: 1 });
    expect(await apply(cloud, userA, b)).toEqual({ status: 'applied', revision: 1 });
    const feed = await pull(cloud, userA);
    expect(feed.map((c) => c.aggregateType)).toEqual(expect.arrayContaining(['goal', 'bodyweight']));
    expect(await pull(cloud, userB)).toEqual([]);
  });
});
