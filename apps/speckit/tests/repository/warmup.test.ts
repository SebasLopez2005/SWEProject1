// T418 — warm-up sets (FR-512, SC-505, TR-04): recorded like sets, but never start rest and add
// zero to every working-set view.
import { describe, expect, it } from 'vitest';
import { exerciseSeries, muscleScores } from '../../src/domain/progress';
import { summarize } from '../../src/domain/summary';
import { openRepo } from '../helpers';
import { validateOperation } from '../schema';

describe('warm-up sets', () => {
  it('two warm-ups and three working sets: rest, summary, history, progress, map and goals', async () => {
    const { repo } = await openRepo();
    await repo.updateSettings({ unit: 'kg' });
    const w = await repo.startWorkout({ date: '2026-11-28' });
    const e = (await repo.addEntry(w.id, 'ex-bench')).entries[0].id;
    let view = await repo.addWarmupSet(e);
    view = await repo.addWarmupSet(e);
    const warm = view.entries[0].sets.filter((s) => s.phase === 'warmup');
    expect(warm.map((s) => s.position)).toEqual([1, 2]);
    await repo.recordSet(e, warm[0].id, { loadTenths: 200, unit: 'kg', reps: 10 });
    expect(await repo.getRestState()).toBeNull();
    await repo.recordSet(e, warm[1].id, { loadTenths: 400, unit: 'kg', reps: 5 });
    expect(await repo.getRestState()).toBeNull();
    for (let i = 0; i < 3; i++) await repo.recordSet(e, null, { loadTenths: 600, unit: 'kg', reps: 5 });
    expect(await repo.getRestState()).not.toBeNull();
    const final = await repo.getWorkout(w.id);
    expect(final.entries[0].sets.map((s) => s.phase)).toEqual(['warmup', 'warmup', 'working', 'working', 'working']);
    const s = summarize(final, 'kg');
    expect([s.doneSets, s.warmupSets, s.weightedVolume]).toEqual([3, 2, 900]);
    for (const op of await repo.pendingOperations()) expect(validateOperation(op)).toBe(true);

    await repo.finishWorkout(w.id);
    const [row] = (await repo.listHistory()).rows;
    expect(row.doneSets).toBe(3);
    const range = { from: '2026-11-24', to: '2026-11-30' };
    const data = await repo.progressWorkouts(range.from, range.to);
    expect(exerciseSeries(data, 'ex-bench', 'kg', range)[0].value).toBe(900);
    expect(muscleScores(data, range).regions.find((r) => r.slug === 'chest')?.score).toBe(3);
    await repo.saveGoal({ exerciseId: 'ex-bench', targetLoadTenths: 400, targetUnit: 'kg', minReps: 10, deadline: null });
    const [g] = await repo.goalProgress();
    expect(g.status.best).toBeNull(); // the 20 kg × 10 warm-up does not count
  });

  it('a finished workout must keep a working set, not just a warm-up', async () => {
    const { repo } = await openRepo();
    await repo.updateSettings({ unit: 'kg' });
    const w = await repo.startWorkout({ date: '2026-11-28' });
    const e = (await repo.addEntry(w.id, 'ex-bench')).entries[0].id;
    const v = await repo.addWarmupSet(e);
    await repo.recordSet(e, v.entries[0].sets[0].id, { loadTenths: 200, unit: 'kg', reps: 10 });
    const after = await repo.recordSet(e, null, { loadTenths: 600, unit: 'kg', reps: 5 });
    await repo.finishWorkout(w.id);
    const working = after.entries[0].sets.find((s) => s.phase === 'working')!;
    await expect(repo.deleteSet(working.id)).rejects.toMatchObject({ code: 'LAST_SET' });
  });
});

describe('warm-ups at finish and save-as-routine', () => {
  it('a warm-up alone cannot finish a workout, and routines copy working sets only', async () => {
    const { repo } = await openRepo();
    await repo.updateSettings({ unit: 'kg' });
    const w = await repo.startWorkout({ date: '2026-11-28' });
    const e = (await repo.addEntry(w.id, 'ex-bench')).entries[0].id;
    const v = await repo.addWarmupSet(e);
    await repo.recordSet(e, v.entries[0].sets[0].id, { loadTenths: 400, unit: 'kg', reps: 10 });
    await expect(repo.finishWorkout(w.id)).rejects.toMatchObject({ code: 'NOTHING_RECORDED' });
    await repo.recordSet(e, null, { loadTenths: 750, unit: 'kg', reps: 6 });
    await repo.recordSet(e, null, { loadTenths: 750, unit: 'kg', reps: 6 });
    await repo.finishWorkout(w.id);
    const [item] = await repo.previewRoutineFromWorkout(w.id, { useResultsAsTargets: true });
    expect(item).toMatchObject({ setCount: 2, targetReps: 6, targetLoadTenths: 750 });
  });
});
