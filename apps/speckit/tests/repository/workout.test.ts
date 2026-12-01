// T029 / T036 — ad hoc workouts in the repository (FR-001, FR-002, FR-005, FR-008, FR-009,
// FR-013, FR-014, FR-015).
import { describe, expect, it } from 'vitest';
import { openRepo } from '../helpers';
import { validateOperation } from '../schema';

async function ready() {
  const ctx = await openRepo();
  await ctx.repo.updateSettings({ unit: 'kg' });
  return ctx;
}

describe('ad hoc workout', () => {
  it('starts dated today with no entries, and only one can be active', async () => {
    const { repo } = await ready();
    const w = await repo.startWorkout();
    expect(w).toMatchObject({ workoutDate: '2026-11-30', state: 'active', entries: [] });
    expect(w.startedAt).not.toBeNull();
    await expect(repo.startWorkout()).rejects.toMatchObject({ code: 'ACTIVE_EXISTS' });
    expect((await repo.getActiveWorkout())?.id).toBe(w.id);
  });

  it('adds entries in order with the preferred unit and marks the exercise recently used', async () => {
    const { repo, clock } = await ready();
    const w = await repo.startWorkout();
    await repo.addEntry(w.id, 'ex-bench');
    clock.advance(1000);
    const after = await repo.addEntry(w.id, 'ex-pushup');
    expect(after.entries.map((e) => [e.exercise.id, e.position, e.unit])).toEqual([
      ['ex-bench', 1, 'kg'],
      ['ex-pushup', 2, 'kg'],
    ]);
    const recent = await repo.searchExercises({ text: '' });
    expect(recent.slice(0, 2).map((e) => e.id)).toEqual(['ex-pushup', 'ex-bench']);
  });

  it('records sets by logging type and rejects invalid values without saving', async () => {
    const { repo } = await ready();
    const w = await repo.startWorkout();
    const withEntries = await repo.addEntry(w.id, 'ex-bench');
    const bench = withEntries.entries[0].id;
    const r1 = await repo.recordSet(bench, null, { loadTenths: 600, unit: 'kg', reps: 8 });
    expect(r1.entries[0].sets).toHaveLength(1);
    expect(r1.entries[0].sets[0]).toMatchObject({ position: 1, state: 'done', actualLoadTenths: 600, actualUnit: 'kg', actualReps: 8 });
    await expect(repo.recordSet(bench, null, { loadTenths: 10000, unit: 'kg', reps: 8 })).rejects.toMatchObject({ code: 'VALIDATION', field: 'load' });
    await expect(repo.recordSet(bench, null, { loadTenths: 600, unit: 'kg', reps: 0 })).rejects.toMatchObject({ code: 'VALIDATION', field: 'reps' });
    const pushups = (await repo.addEntry(w.id, 'ex-pushup')).entries[1].id;
    const r2 = await repo.recordSet(pushups, null, { reps: 15 });
    expect(r2.entries[1].sets[0]).toMatchObject({ actualReps: 15, actualLoadTenths: null });
    const plank = (await repo.addEntry(w.id, 'ex-plank')).entries[2].id;
    await expect(repo.recordSet(plank, null, { seconds: 0 })).rejects.toMatchObject({ field: 'seconds' });
    const r3 = await repo.recordSet(plank, null, { seconds: 45 });
    expect(r3.entries[2].sets[0].actualSeconds).toBe(45);
    expect(r3.lastSetAt).not.toBeNull();
  });

  it('edits a recorded set with the same validation', async () => {
    const { repo } = await ready();
    const w = await repo.startWorkout();
    const e = (await repo.addEntry(w.id, 'ex-bench')).entries[0].id;
    const s = (await repo.recordSet(e, null, { loadTenths: 600, unit: 'kg', reps: 8 })).entries[0].sets[0].id;
    const edited = await repo.editSet(s, { loadTenths: 600, unit: 'kg', reps: 7, rir: 2 });
    expect(edited.entries[0].sets[0]).toMatchObject({ actualReps: 7, actualRir: 2 });
    await expect(repo.editSet(s, { loadTenths: 600, unit: 'kg', reps: 7, rir: 9 })).rejects.toMatchObject({ field: 'rir' });
  });

  it('deletes a set, renumbers, and undo restores it in place; the next change clears undo', async () => {
    const { repo } = await ready();
    const w = await repo.startWorkout();
    const e = (await repo.addEntry(w.id, 'ex-bench')).entries[0].id;
    await repo.recordSet(e, null, { loadTenths: 600, unit: 'kg', reps: 8 });
    await repo.recordSet(e, null, { loadTenths: 600, unit: 'kg', reps: 7 });
    const three = await repo.recordSet(e, null, { loadTenths: 600, unit: 'kg', reps: 6 });
    const middle = three.entries[0].sets[1].id;
    const afterDelete = await repo.deleteSet(middle);
    expect(afterDelete.entries[0].sets.map((s) => [s.position, s.actualReps])).toEqual([
      [1, 8],
      [2, 6],
    ]);
    expect(await repo.canUndo()).toBe(true);
    const restored = await repo.undoDelete();
    expect(restored.entries[0].sets.map((s) => [s.position, s.actualReps])).toEqual([
      [1, 8],
      [2, 7],
      [3, 6],
    ]);
    await repo.deleteSet(middle);
    await repo.recordSet(e, null, { loadTenths: 600, unit: 'kg', reps: 5 });
    expect(await repo.canUndo()).toBe(false);
    await expect(repo.undoDelete()).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('deletes an entry with its sets and undo restores both', async () => {
    const { repo } = await ready();
    const w = await repo.startWorkout();
    await repo.addEntry(w.id, 'ex-bench');
    const two = await repo.addEntry(w.id, 'ex-pushup');
    await repo.recordSet(two.entries[0].id, null, { loadTenths: 600, unit: 'kg', reps: 8 });
    const after = await repo.deleteEntry(two.entries[0].id);
    expect(after.entries.map((x) => [x.exercise.id, x.position])).toEqual([['ex-pushup', 1]]);
    const back = await repo.undoDelete();
    expect(back.entries.map((x) => [x.exercise.id, x.position, x.sets.length])).toEqual([
      ['ex-bench', 1, 1],
      ['ex-pushup', 2, 0],
    ]);
  });

  it('refuses to finish without a recorded set, and drops empty entries when finishing', async () => {
    const { repo, clock } = await ready();
    const w = await repo.startWorkout();
    await repo.addEntry(w.id, 'ex-bench');
    await expect(repo.finishWorkout(w.id)).rejects.toMatchObject({ code: 'NOTHING_RECORDED' });
    const withTwo = await repo.addEntry(w.id, 'ex-pushup');
    await repo.recordSet(withTwo.entries[1].id, null, { reps: 12 });
    clock.advance(30 * 60_000);
    const { workout, droppedEntries } = await repo.finishWorkout(w.id);
    expect(workout.state).toBe('finished');
    expect(workout.entries.map((e) => [e.exercise.id, e.position])).toEqual([['ex-pushup', 1]]);
    expect(droppedEntries).toEqual(['Barbell Bench Press - Medium Grip']);
    expect(workout.finishedAt! - workout.startedAt!).toBe(30 * 60_000);
    expect(await repo.getActiveWorkout()).toBeNull();
  });

  it('Finish now ends the duration at the last recorded set (FR-014)', async () => {
    const { repo, clock } = await ready();
    const w = await repo.startWorkout();
    const e = (await repo.addEntry(w.id, 'ex-pushup')).entries[0].id;
    clock.advance(10 * 60_000);
    await repo.recordSet(e, null, { reps: 12 });
    clock.advance(24 * 60 * 60_000); // reopened the next day
    const { workout } = await repo.finishWorkout(w.id, { finishNow: true });
    expect(workout.finishedAt! - workout.startedAt!).toBe(10 * 60_000);
    expect(workout.workoutDate).toBe('2026-11-30');
  });

  it('discard removes the workout and queues a tombstone', async () => {
    const { repo } = await ready();
    const w = await repo.startWorkout();
    await repo.discardWorkout(w.id);
    expect(await repo.getActiveWorkout()).toBeNull();
    const ops = await repo.pendingOperations();
    const last = ops[ops.length - 1];
    expect(last).toMatchObject({ aggregateType: 'workout', aggregateId: w.id, payload: { deleted: true } });
  });

  it('writes exactly one schema-valid outbox operation per workout mutation', async () => {
    const { repo } = await ready();
    const before = (await repo.pendingOperations()).length;
    const w = await repo.startWorkout();
    const e = (await repo.addEntry(w.id, 'ex-bench')).entries[0].id;
    await repo.recordSet(e, null, { loadTenths: 600, unit: 'kg', reps: 8 });
    await repo.finishWorkout(w.id);
    const ops = (await repo.pendingOperations()).slice(before);
    expect(ops.map((o) => o.aggregateType)).toEqual(['workout', 'workout', 'workout', 'workout']);
    for (const op of ops) expect(validateOperation(op), JSON.stringify(validateOperation.errors)).toBe(true);
    expect(ops[3].payload).toMatchObject({ state: 'finished' });
  });

  it('rejects a future date and records no duration for an earlier date', async () => {
    const { repo } = await ready();
    await expect(repo.startWorkout({ date: '2026-12-01' })).rejects.toMatchObject({ code: 'VALIDATION', field: 'date' });
    const w = await repo.startWorkout({ date: '2026-11-27' });
    expect(w).toMatchObject({ workoutDate: '2026-11-27', startedAt: null });
  });
});
