// T212 — correcting and deleting finished workouts (FR-304–FR-307, SC-302, SC-303).
import { describe, expect, it } from 'vitest';
import { openRepo } from '../helpers';
import { validateOperation } from '../schema';

async function finished(sets = 2) {
  const ctx = await openRepo();
  await ctx.repo.updateSettings({ unit: 'kg' });
  const w = await ctx.repo.startWorkout();
  const e = (await ctx.repo.addEntry(w.id, 'ex-bench')).entries[0].id;
  for (let i = 0; i < sets; i++) await ctx.repo.recordSet(e, null, { loadTenths: 600, unit: 'kg', reps: 8 });
  const { workout } = await ctx.repo.finishWorkout(w.id);
  return { ...ctx, workout, entryId: e };
}

describe('corrections', () => {
  it("edits a set on a finished workout; 'Last time' shows the new value; no rest starts (SC-302)", async () => {
    const { repo, workout } = await finished();
    const setId = workout.entries[0].sets[1].id;
    await repo.editSet(setId, { loadTenths: 600, unit: 'kg', reps: 10 });
    expect((await repo.previousPerformance('ex-bench'))?.sets.map((s) => s.actualReps)).toEqual([8, 10]);
    await expect(repo.editSet(setId, { loadTenths: 600, unit: 'kg', reps: 0 })).rejects.toMatchObject({ code: 'VALIDATION' });
    await repo.recordSet(workout.entries[0].id, null, { loadTenths: 650, unit: 'kg', reps: 6 });
    expect(await repo.getRestState()).toBeNull();
    expect((await repo.getWorkout(workout.id)).state).toBe('finished');
  });

  it('adds an entry to a finished workout', async () => {
    const { repo, workout } = await finished();
    const v = await repo.addEntry(workout.id, 'ex-squat');
    await repo.recordSet(v.entries[1].id, null, { loadTenths: 800, unit: 'kg', reps: 5 });
    expect((await repo.getWorkout(workout.id)).entries).toHaveLength(2);
  });

  it('refuses to remove the last done set or entry (FR-305)', async () => {
    const { repo, workout } = await finished(1);
    await expect(repo.deleteSet(workout.entries[0].sets[0].id)).rejects.toMatchObject({ code: 'LAST_SET' });
    await expect(repo.deleteEntry(workout.entries[0].id)).rejects.toMatchObject({ code: 'LAST_SET' });
  });

  it('moves the date but never into the future (FR-304)', async () => {
    const { repo, workout } = await finished();
    expect((await repo.changeWorkoutDate(workout.id, '2026-11-20')).workoutDate).toBe('2026-11-20');
    await expect(repo.changeWorkoutDate(workout.id, '2027-01-01')).rejects.toMatchObject({ code: 'VALIDATION' });
  });

  it('deletes a workout everywhere and queues a tombstone (FR-306, SC-303)', async () => {
    const { repo, workout } = await finished();
    await repo.deleteFinishedWorkout(workout.id);
    expect((await repo.listHistory()).rows).toEqual([]);
    expect(await repo.previousPerformance('ex-bench')).toBeNull();
    expect(await repo.exerciseHistory('ex-bench')).toEqual([]);
    const ops = await repo.pendingOperations();
    expect(ops[ops.length - 1]).toMatchObject({ aggregateId: workout.id, payload: { deleted: true } });
    expect(validateOperation(ops[ops.length - 1])).toBe(true);
  });
});
