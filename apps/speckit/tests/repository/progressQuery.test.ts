// T301, T315 — the P4 query and refresh after corrections (data-model.md, FR-411, SC-404).
import { describe, expect, it } from 'vitest';
import { exerciseSeries, muscleScores } from '../../src/domain/progress';
import { openRepo } from '../helpers';

async function ready() {
  const ctx = await openRepo();
  await ctx.repo.updateSettings({ unit: 'kg' });
  return ctx;
}

describe('progress query', () => {
  it('returns finished workouts with done working sets only, grouped by workout and entry', async () => {
    const { repo } = await ready();
    const w = await repo.startWorkout({ date: '2026-11-20' });
    const e = (await repo.addEntry(w.id, 'ex-bench')).entries[0].id;
    await repo.recordSet(e, null, { loadTenths: 600, unit: 'kg', reps: 5 });
    await repo.recordSet(e, null, { loadTenths: 1350, unit: 'lb', reps: 5 });
    await repo.finishWorkout(w.id);
    const active = await repo.startWorkout({ date: '2026-11-21' });
    const e2 = (await repo.addEntry(active.id, 'ex-squat')).entries[0].id;
    await repo.recordSet(e2, null, { loadTenths: 800, unit: 'kg', reps: 5 });

    const data = await repo.progressWorkouts(null, '2026-11-30');
    expect(data).toHaveLength(1);
    expect(data[0]).toMatchObject({ id: w.id, date: '2026-11-20' });
    expect(data[0].entries).toHaveLength(1);
    expect(data[0].entries[0]).toMatchObject({ exerciseId: 'ex-bench', loggingType: 'weight_reps', primary: ['chest'], secondary: ['shoulders', 'triceps'] });
    expect(data[0].entries[0].sets).toEqual([
      { loadTenths: 600, unit: 'kg', reps: 5, seconds: null },
      { loadTenths: 1350, unit: 'lb', reps: 5, seconds: null },
    ]);
    expect(await repo.earliestFinishedDate()).toBe('2026-11-20');
    expect(await repo.progressWorkouts('2026-11-21', '2026-11-30')).toEqual([]);
  });

  it('includes custom and archived exercises', async () => {
    const { repo } = await ready();
    const ex = await repo.saveCustomExercise({ name: 'Ring Muscle-Up', loggingType: 'reps', primaryMuscles: ['lats'] });
    const w = await repo.startWorkout({ date: '2026-11-20' });
    const e = (await repo.addEntry(w.id, ex.id)).entries[0].id;
    await repo.recordSet(e, null, { reps: 3 });
    await repo.finishWorkout(w.id);
    await repo.setExerciseArchived(ex.id, true);
    const data = await repo.progressWorkouts(null, '2026-11-30');
    expect(data[0].entries[0]).toMatchObject({ exerciseName: 'Ring Muscle-Up', primary: ['lats'] });
  });

  it('a deleted set lowers the series and the region score on the next read (SC-404)', async () => {
    const { repo } = await ready();
    const w = await repo.startWorkout({ date: '2026-11-28' });
    const view = await repo.addEntry(w.id, 'ex-bench');
    const e = view.entries[0].id;
    for (let i = 0; i < 4; i++) await repo.recordSet(e, null, { loadTenths: 600, unit: 'kg', reps: 5 });
    await repo.finishWorkout(w.id);
    const range = { from: '2026-11-24', to: '2026-11-30' };
    const before = await repo.progressWorkouts(range.from, range.to);
    expect(exerciseSeries(before, 'ex-bench', 'kg', range)[0].value).toBe(1200);
    expect(muscleScores(before, range).regions.find((r) => r.slug === 'chest')?.score).toBe(4);

    const full = await repo.getWorkout(w.id);
    await repo.deleteSet(full!.entries[0].sets[0].id);
    const after = await repo.progressWorkouts(range.from, range.to);
    expect(exerciseSeries(after, 'ex-bench', 'kg', range)[0].value).toBe(900);
    expect(muscleScores(after, range).regions.find((r) => r.slug === 'chest')?.score).toBe(3);
  });
});
