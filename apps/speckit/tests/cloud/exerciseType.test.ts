// T203 — the P3 cloud migration accepts custom exercises as a record type (FR-313) while still
// rejecting unknown types; accepted types now come from sync_aggregate_type.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startCloud, type Cloud } from './pgliteHarness';
import { apply, op, pull, userA } from './helpers';

let cloud: Cloud;
beforeAll(async () => {
  cloud = await startCloud();
  await cloud.addUser(userA);
});
afterAll(() => cloud.close());

describe('exercise record type', () => {
  it('applies and feeds a custom exercise', async () => {
    const o = op({
      aggregateType: 'exercise',
      payload: { name: 'Ring Dips', loggingType: 'reps', primaryMuscles: ['chest'], secondaryMuscles: ['triceps'], archived: false, everUsed: false },
    });
    expect(await apply(cloud, userA, o)).toEqual({ status: 'applied', revision: 1 });
    expect((await pull(cloud, userA)).at(-1)).toMatchObject({ aggregateType: 'exercise', aggregateId: o.aggregateId });
  });

  it('still rejects unknown types and keeps the workout rules', async () => {
    expect(await apply(cloud, userA, op({ aggregateType: 'nutrition' as never }))).toEqual({ status: 'rejected', reason: 'unknown_type' });
    expect(await apply(cloud, userA, op({ aggregateType: 'workout', payload: { workoutDate: '2999-01-01', state: 'finished' } }))).toEqual({
      status: 'rejected',
      reason: 'future_date',
    });
  });

  it('does not let app roles add accepted types', async () => {
    await expect(cloud.as(userA, (db) => db.query("insert into public.sync_aggregate_type values ('hack')"))).rejects.toThrow(/permission denied/);
  });
});
