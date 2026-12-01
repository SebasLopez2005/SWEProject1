// T045 — routines and planned workouts (FR-019–FR-024).
import { describe, expect, it } from 'vitest';
import { openRepo } from '../helpers';
import { validateOperation } from '../schema';

const benchItem = { exerciseId: 'ex-bench', setCount: 4, targetReps: 12, targetLoadTenths: 600, targetUnit: 'kg' as const, targetRirMin: 1, targetRirMax: 3, restMode: 'custom' as const, restSeconds: 120 };
const plankItem = { exerciseId: 'ex-plank', setCount: 3, targetSeconds: 45, restMode: 'default' as const };

async function ready() {
  const ctx = await openRepo();
  await ctx.repo.updateSettings({ unit: 'kg' });
  return ctx;
}

describe('routines', () => {
  it('saves a routine with targets and lists it', async () => {
    const { repo } = await ready();
    const r = await repo.saveRoutine({ name: 'Upper A', items: [benchItem, plankItem] });
    const list = await repo.listRoutines();
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ id: r.id, name: 'Upper A' });
    expect(list[0].items.map((i) => [i.exercise.id, i.position, i.setCount])).toEqual([
      ['ex-bench', 1, 4],
      ['ex-plank', 2, 3],
    ]);
    expect(list[0].items[0]).toMatchObject({ targetReps: 12, targetLoadTenths: 600, targetRirMin: 1, targetRirMax: 3, restMode: 'custom', restSeconds: 120 });
    const ops = await repo.pendingOperations();
    const op = ops[ops.length - 1];
    expect(op.aggregateType).toBe('routine');
    expect(validateOperation(op), JSON.stringify(validateOperation.errors)).toBe(true);
  });

  it('rejects invalid ranges, empty routines and duplicate names ignoring case and spaces', async () => {
    const { repo } = await ready();
    await expect(repo.saveRoutine({ name: 'A', items: [{ ...benchItem, targetRirMin: 3, targetRirMax: 1 }] })).rejects.toMatchObject({ code: 'VALIDATION', field: 'targetRir' });
    await expect(repo.saveRoutine({ name: 'A', items: [{ ...benchItem, setCount: 0 }] })).rejects.toMatchObject({ field: 'setCount' });
    await expect(repo.saveRoutine({ name: 'A', items: [] })).rejects.toMatchObject({ field: 'items' });
    await expect(repo.saveRoutine({ name: '  ', items: [benchItem] })).rejects.toMatchObject({ field: 'name' });
    await repo.saveRoutine({ name: 'Upper A', items: [benchItem] });
    await expect(repo.saveRoutine({ name: 'upper  a', items: [benchItem] })).rejects.toMatchObject({ code: 'DUPLICATE_NAME' });
  });

  it('edits and reorders a routine, keeping its id', async () => {
    const { repo } = await ready();
    const r = await repo.saveRoutine({ name: 'Upper A', items: [benchItem, plankItem] });
    const edited = await repo.saveRoutine({ id: r.id, name: 'Upper A', items: [plankItem, { ...benchItem, setCount: 3 }] });
    expect(edited.id).toBe(r.id);
    expect(edited.items.map((i) => [i.exercise.id, i.setCount])).toEqual([
      ['ex-plank', 3],
      ['ex-bench', 3],
    ]);
  });

  it('deletes a routine and queues a tombstone', async () => {
    const { repo } = await ready();
    const r = await repo.saveRoutine({ name: 'Upper A', items: [benchItem] });
    await repo.deleteRoutine(r.id);
    expect(await repo.listRoutines()).toEqual([]);
    const ops = await repo.pendingOperations();
    expect(ops[ops.length - 1]).toMatchObject({ aggregateType: 'routine', aggregateId: r.id, payload: { deleted: true } });
  });
});

describe('planned workout', () => {
  it('starts from a routine with pending rows carrying the targets', async () => {
    const { repo } = await ready();
    const r = await repo.saveRoutine({ name: 'Upper A', items: [benchItem, plankItem] });
    const w = await repo.startFromRoutine(r.id);
    expect(w.routineName).toBe('Upper A');
    expect(w.entries.map((e) => [e.exercise.id, e.planned, e.sets.length, e.restMode, e.restSeconds])).toEqual([
      ['ex-bench', true, 4, 'custom', 120],
      ['ex-plank', true, 3, 'default', null],
    ]);
    expect(w.entries[0].sets[0]).toMatchObject({ state: 'pending', targetReps: 12, targetLoadTenths: 600, targetUnit: 'kg', targetRirMin: 1, targetRirMax: 3, actualReps: null });
    expect(w.entries[1].sets[0]).toMatchObject({ targetSeconds: 45 });
    await expect(repo.startFromRoutine(r.id)).rejects.toMatchObject({ code: 'ACTIVE_EXISTS' });
  });

  it('records against the target without changing it, and keeps the snapshot after routine edits', async () => {
    const { repo } = await ready();
    const r = await repo.saveRoutine({ name: 'Upper A', items: [benchItem] });
    const w = await repo.startFromRoutine(r.id);
    const e = w.entries[0];
    const after = await repo.recordSet(e.id, e.sets[0].id, { loadTenths: 600, unit: 'kg', reps: 11, rir: 2 });
    expect(after.entries[0].sets[0]).toMatchObject({ state: 'done', actualReps: 11, actualRir: 2, targetReps: 12 });
    await repo.saveRoutine({ id: r.id, name: 'Upper A', items: [{ ...benchItem, targetReps: 5 }] });
    await repo.deleteRoutine(r.id);
    const still = await repo.getWorkout(w.id);
    expect(still.entries[0].sets.map((s) => s.targetReps)).toEqual([12, 12, 12, 12]);
    expect(still.routineName).toBe('Upper A');
  });

  it('skips, unskips and undoes a recorded row', async () => {
    const { repo } = await ready();
    const r = await repo.saveRoutine({ name: 'Upper A', items: [benchItem] });
    const w = await repo.startFromRoutine(r.id);
    const [s1, , , s4] = w.entries[0].sets;
    await repo.recordSet(w.entries[0].id, s1.id, { loadTenths: 600, unit: 'kg', reps: 11 });
    expect((await repo.skipSet(s4.id)).entries[0].sets[3].state).toBe('skipped');
    expect((await repo.unskipSet(s4.id)).entries[0].sets[3].state).toBe('pending');
    const undone = await repo.undoSet(s1.id);
    expect(undone.entries[0].sets[0]).toMatchObject({ state: 'pending', actualReps: 11 });
    await expect(repo.skipSet(s1.id).then(() => repo.skipSet(s1.id))).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('allows extra sets and unplanned exercises', async () => {
    const { repo } = await ready();
    const r = await repo.saveRoutine({ name: 'Upper A', items: [{ ...benchItem, setCount: 1 }] });
    const w = await repo.startFromRoutine(r.id);
    const extra = await repo.recordSet(w.entries[0].id, null, { loadTenths: 600, unit: 'kg', reps: 6 });
    expect(extra.entries[0].sets.map((s) => [s.position, s.state])).toEqual([
      [1, 'pending'],
      [2, 'done'],
    ]);
    const more = await repo.addEntry(w.id, 'ex-pushup');
    expect(more.entries[1]).toMatchObject({ planned: false });
  });

  it('finishing needs a completed working set and confirmation; pending rows become skipped', async () => {
    const { repo } = await ready();
    const r = await repo.saveRoutine({ name: 'Upper A', items: [benchItem] });
    const w = await repo.startFromRoutine(r.id);
    await expect(repo.finishWorkout(w.id)).rejects.toMatchObject({ code: 'NOTHING_RECORDED' });
    await repo.recordSet(w.entries[0].id, w.entries[0].sets[0].id, { loadTenths: 600, unit: 'kg', reps: 11 });
    await expect(repo.finishWorkout(w.id)).rejects.toMatchObject({ code: 'NEEDS_CONFIRMATION', detail: { pending: 3 } });
    const { workout, skippedCount } = await repo.finishWorkout(w.id, { confirmSkips: true });
    expect(skippedCount).toBe(3);
    expect(workout.entries[0].sets.map((s) => s.state)).toEqual(['done', 'skipped', 'skipped', 'skipped']);
  });
});
