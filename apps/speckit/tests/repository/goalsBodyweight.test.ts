// T407, T409 — goals and bodyweight in the repository (FR-501–FR-505, SC-501, SC-502).
import { describe, expect, it } from 'vitest';
import { openRepo } from '../helpers';
import { validateOperation } from '../schema';

async function ready() {
  const ctx = await openRepo();
  await ctx.repo.updateSettings({ unit: 'kg' });
  return ctx;
}

describe('goals', () => {
  it('evaluates against logged sets and recalculates after a deletion (FR-502)', async () => {
    const { repo } = await ready();
    const id = await repo.saveGoal({ exerciseId: 'ex-bench', targetLoadTenths: 2250, targetUnit: 'lb', minReps: 5, deadline: null });
    const w = await repo.startWorkout({ date: '2026-11-20' });
    const e = (await repo.addEntry(w.id, 'ex-bench')).entries[0].id;
    await repo.recordSet(e, null, { loadTenths: 2300, unit: 'lb', reps: 3 });
    const view = await repo.recordSet(e, null, { loadTenths: 1021, unit: 'kg', reps: 5 });
    await repo.finishWorkout(w.id);
    let [g] = await repo.goalProgress();
    expect(g).toMatchObject({ id, exerciseName: 'Barbell Bench Press - Medium Grip', status: { met: true, best: { workoutId: w.id, loadTenths: 1021 } } });
    await repo.deleteSet(view.entries[0].sets[1].id);
    [g] = await repo.goalProgress();
    expect(g.status.met).toBe(false);
    expect(g.status.best).toBeNull();
  });

  it('refuses non-weighted exercises and bad values; writes schema-valid operations', async () => {
    const { repo } = await ready();
    await expect(repo.saveGoal({ exerciseId: 'ex-plank', targetLoadTenths: 100, targetUnit: 'kg', minReps: 1, deadline: null })).rejects.toMatchObject({ code: 'VALIDATION' });
    await expect(repo.saveGoal({ exerciseId: 'ex-bench', targetLoadTenths: 0, targetUnit: 'kg', minReps: 1, deadline: null })).rejects.toMatchObject({ code: 'VALIDATION' });
    const id = await repo.saveGoal({ exerciseId: 'ex-bench', targetLoadTenths: 1000, targetUnit: 'kg', minReps: 5, deadline: '2027-01-31' });
    await repo.saveGoal({ id, exerciseId: 'ex-bench', targetLoadTenths: 1050, targetUnit: 'kg', minReps: 5, deadline: null });
    await repo.deleteGoal(id);
    const ops = (await repo.pendingOperations()).filter((o) => o.aggregateType === 'goal');
    expect(ops).toHaveLength(3);
    for (const o of ops) expect(validateOperation(o)).toBe(true);
    expect(await repo.listGoals()).toEqual([]);
  });
});

describe('bodyweight', () => {
  it('keeps original units, edits, deletes and refuses the future (SC-502)', async () => {
    const { repo } = await ready();
    const a = await repo.saveBodyweight({ date: '2026-11-20', loadTenths: 800, unit: 'kg' });
    await repo.saveBodyweight({ date: '2026-11-25', loadTenths: 1770, unit: 'lb' });
    expect((await repo.listBodyweight()).map((r) => [r.loadTenths, r.unit])).toEqual([[800, 'kg'], [1770, 'lb']]);
    await repo.saveBodyweight({ id: a, date: '2026-11-21', loadTenths: 795, unit: 'kg' });
    expect((await repo.listBodyweight())[0]).toMatchObject({ date: '2026-11-21', loadTenths: 795 });
    await expect(repo.saveBodyweight({ date: '2999-01-01', loadTenths: 800, unit: 'kg' })).rejects.toMatchObject({ code: 'VALIDATION' });
    await repo.deleteBodyweight(a);
    expect(await repo.listBodyweight()).toHaveLength(1);
    for (const o of (await repo.pendingOperations()).filter((x) => x.aggregateType === 'bodyweight')) expect(validateOperation(o)).toBe(true);
  });

  it('stores a target and reminder preferences in settings, schema-valid (FR-504, FR-505)', async () => {
    const { repo } = await ready();
    const s = await repo.updateSettings({ bodyweightTarget: { loadTenths: 780, unit: 'kg', date: '2027-03-01' }, reminders: { enabled: true, weekdays: [5, 2, 2], time: '18:30' }, restAlert: true });
    expect(s.reminders.weekdays).toEqual([2, 5]);
    expect(await repo.getSettings()).toMatchObject({ bodyweightTarget: { loadTenths: 780, unit: 'kg', date: '2027-03-01' }, reminders: { enabled: true, weekdays: [2, 5], time: '18:30' }, restAlert: true });
    const ops = await repo.pendingOperations();
    expect(validateOperation(ops[ops.length - 1])).toBe(true);
    await expect(repo.updateSettings({ reminders: { enabled: true, weekdays: [1], time: '25:00' } })).rejects.toMatchObject({ code: 'VALIDATION' });
  });
});
