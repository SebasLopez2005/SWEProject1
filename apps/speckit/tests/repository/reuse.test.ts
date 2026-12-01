// T061 — save a finished workout as a routine (FR-025) and log an earlier date (FR-011).
import { describe, expect, it } from 'vitest';
import { openRepo } from '../helpers';
import { validateOperation } from '../schema';

async function finished() {
  const ctx = await openRepo();
  await ctx.repo.updateSettings({ unit: 'kg' });
  const w = await ctx.repo.startWorkout();
  const bench = (await ctx.repo.addEntry(w.id, 'ex-bench')).entries[0].id;
  await ctx.repo.recordSet(bench, null, { loadTenths: 600, unit: 'kg', reps: 8 });
  await ctx.repo.recordSet(bench, null, { loadTenths: 625, unit: 'kg', reps: 6 });
  const plank = (await ctx.repo.addEntry(w.id, 'ex-plank')).entries[1].id;
  await ctx.repo.recordSet(plank, null, { seconds: 45 });
  await ctx.repo.addEntry(w.id, 'ex-pushup'); // no sets: dropped at finish
  const { workout } = await ctx.repo.finishWorkout(w.id);
  return { ...ctx, workout };
}

describe('save workout as routine', () => {
  it('keeps the exercises in order with the same number of sets and rep or time targets, no loads by default', async () => {
    const { repo, workout } = await finished();
    const preview = await repo.previewRoutineFromWorkout(workout.id, { useResultsAsTargets: false });
    expect(preview.map((i) => [i.exerciseId, i.setCount, i.targetReps ?? null, i.targetSeconds ?? null, i.targetLoadTenths ?? null])).toEqual([
      ['ex-bench', 2, 6, null, null],
      ['ex-plank', 1, null, 45, null],
    ]);
    const r = await repo.saveWorkoutAsRoutine(workout.id, { name: 'Home Day', useResultsAsTargets: false });
    expect(r.name).toBe('Home Day');
    expect(r.items.map((i) => [i.exercise.id, i.position, i.setCount])).toEqual([
      ['ex-bench', 1, 2],
      ['ex-plank', 2, 1],
    ]);
    const ops = await repo.pendingOperations();
    expect(validateOperation(ops[ops.length - 1])).toBe(true);
  });

  it('copies completed loads into targets only when asked', async () => {
    const { repo, workout } = await finished();
    const r = await repo.saveWorkoutAsRoutine(workout.id, { name: 'Home Day', useResultsAsTargets: true });
    expect(r.items[0]).toMatchObject({ targetReps: 6, targetLoadTenths: 625, targetUnit: 'kg' });
  });

  it('applies routine name rules', async () => {
    const { repo, workout } = await finished();
    await expect(repo.saveWorkoutAsRoutine(workout.id, { name: '', useResultsAsTargets: false })).rejects.toMatchObject({ field: 'name' });
    await expect(repo.saveWorkoutAsRoutine(workout.id, { name: 'x'.repeat(61), useResultsAsTargets: false })).rejects.toMatchObject({ field: 'name' });
    await repo.saveWorkoutAsRoutine(workout.id, { name: 'Home Day', useResultsAsTargets: false });
    await expect(repo.saveWorkoutAsRoutine(workout.id, { name: 'home day', useResultsAsTargets: false })).rejects.toMatchObject({ code: 'DUPLICATE_NAME' });
  });

  it('only works for finished workouts', async () => {
    const { repo } = await openRepo();
    await repo.updateSettings({ unit: 'kg' });
    const w = await repo.startWorkout();
    await expect(repo.saveWorkoutAsRoutine(w.id, { name: 'X', useResultsAsTargets: false })).rejects.toMatchObject({ code: 'VALIDATION' });
  });
});

describe('earlier date', () => {
  it('logs a past date with no duration, and rejects the future', async () => {
    const { repo } = await openRepo();
    await repo.updateSettings({ unit: 'kg' });
    await expect(repo.startWorkout({ date: '2026-12-01' })).rejects.toMatchObject({ field: 'date' });
    const w = await repo.startWorkout({ date: '2026-11-27' });
    const e = (await repo.addEntry(w.id, 'ex-pushup')).entries[0].id;
    await repo.recordSet(e, null, { reps: 10 });
    const { workout } = await repo.finishWorkout(w.id);
    expect(workout).toMatchObject({ workoutDate: '2026-11-27', startedAt: null, finishedAt: null });
    expect((await repo.previousPerformance('ex-pushup'))?.date).toBe('2026-11-27');
  });
});
