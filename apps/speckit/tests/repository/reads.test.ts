// T031 — previous performance (FR-007) and exercise search (FR-018).
import { describe, expect, it } from 'vitest';
import { openRepo } from '../helpers';

async function finishedBench(repo: Awaited<ReturnType<typeof openRepo>>['repo'], reps: number[], date?: string) {
  const w = await repo.startWorkout(date ? { date } : {});
  const e = (await repo.addEntry(w.id, 'ex-bench')).entries[0].id;
  for (const r of reps) await repo.recordSet(e, null, { loadTenths: 600, unit: 'kg', reps: r });
  return (await repo.finishWorkout(w.id)).workout;
}

describe('previous performance', () => {
  it('is "no previous record" with no finished workouts', async () => {
    const { repo } = await openRepo();
    await repo.updateSettings({ unit: 'kg' });
    expect(await repo.previousPerformance('ex-bench')).toBeNull();
  });

  it('uses the most recent finished workout by date and ignores the active one', async () => {
    const { repo } = await openRepo();
    await repo.updateSettings({ unit: 'kg' });
    await finishedBench(repo, [10, 10], '2026-11-20');
    await finishedBench(repo, [8, 8, 8], '2026-11-26');
    const active = await repo.startWorkout();
    const e = (await repo.addEntry(active.id, 'ex-bench')).entries[0].id;
    await repo.recordSet(e, null, { loadTenths: 700, unit: 'kg', reps: 3 });
    const prev = await repo.previousPerformance('ex-bench', active.id);
    expect(prev?.date).toBe('2026-11-26');
    expect(prev?.sets.map((s) => s.actualReps)).toEqual([8, 8, 8]);
  });

  it('suggests the next set from the entry, then from previous performance', async () => {
    const { repo } = await openRepo();
    await repo.updateSettings({ unit: 'kg' });
    await finishedBench(repo, [8], '2026-11-26');
    const w = await repo.startWorkout();
    const e = (await repo.addEntry(w.id, 'ex-bench')).entries[0].id;
    expect(await repo.suggestSet(e)).toMatchObject({ loadTenths: 600, reps: 8 });
    await repo.recordSet(e, null, { loadTenths: 625, unit: 'kg', reps: 6 });
    expect(await repo.suggestSet(e)).toMatchObject({ loadTenths: 625, reps: 6 });
  });
});

describe('exercise search', () => {
  it('matches any part of the name, ignoring case', async () => {
    const { repo } = await openRepo();
    const r = await repo.searchExercises({ text: 'BENCH' });
    expect(r.map((e) => e.id).sort()).toEqual(['ex-bench', 'ex-incline']);
    expect((await repo.searchExercises({ text: 'ush' })).map((e) => e.id)).toEqual(['ex-pushup']);
  });

  it('filters by muscle and combines with text', async () => {
    const { repo } = await openRepo();
    expect((await repo.searchExercises({ text: '', muscle: 'chest' })).map((e) => e.id).sort()).toEqual(['ex-bench', 'ex-incline', 'ex-pushup']);
    expect((await repo.searchExercises({ text: 'push', muscle: 'chest' })).map((e) => e.id)).toEqual(['ex-pushup']);
  });

  it('with empty text, shows up to 10 recently used first', async () => {
    const { repo, clock } = await openRepo();
    await repo.updateSettings({ unit: 'kg' });
    const w = await repo.startWorkout();
    await repo.addEntry(w.id, 'ex-plank');
    clock.advance(1000);
    await repo.addEntry(w.id, 'ex-squat');
    const r = await repo.searchExercises({ text: '' });
    expect(r.slice(0, 2).map((e) => e.id)).toEqual(['ex-squat', 'ex-plank']);
    expect(r).toHaveLength(5);
  });
});
