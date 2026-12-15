// Weekly plan: weekday → routine, synced inside the settings record and read by the widget link.
import { describe, expect, it } from 'vitest';
import { applySettings } from '../../src/sync/apply';
import { openRepo } from '../helpers';
import { validateOperation } from '../schema';

const benchItem = { exerciseId: 'ex-bench', setCount: 3, targetReps: 8, restMode: 'default' as const };

// The test clock starts on Monday 2026-11-30, which is Expo weekday 2.
async function ready() {
  const ctx = await openRepo();
  await ctx.repo.updateSettings({ unit: 'kg' });
  const upper = await ctx.repo.saveRoutine({ name: 'Upper A', items: [benchItem] });
  return { ...ctx, upper };
}

describe('weekly plan', () => {
  it('stores a routine per weekday and resolves today', async () => {
    const { repo, upper } = await ready();
    expect((await repo.getSettings()).schedule).toEqual({});
    expect(await repo.scheduledRoutine()).toBeNull();

    const s = await repo.updateSettings({ schedule: { '2': upper.id, '5': upper.id } });
    expect(s.schedule).toEqual({ '2': upper.id, '5': upper.id });
    expect((await repo.getSettings()).schedule).toEqual({ '2': upper.id, '5': upper.id });
    expect((await repo.scheduledRoutine())?.name).toBe('Upper A');
    expect(await repo.scheduledRoutine('2026-12-01')).toBeNull(); // Tuesday is a rest day
    expect((await repo.scheduledRoutine('2026-12-03'))?.id).toBe(upper.id); // Thursday
  });

  it('queues a schema-valid settings operation that carries the plan', async () => {
    const { repo, upper } = await ready();
    await repo.updateSettings({ schedule: { '2': upper.id } });
    const ops = (await repo.pendingOperations()).filter((o) => o.aggregateType === 'settings');
    const last = ops[ops.length - 1];
    expect(last.payload).toMatchObject({ schedule: { '2': upper.id } });
    for (const o of ops) expect(validateOperation(o)).toBe(true);
  });

  it('refuses unknown routines and day keys outside 1–7', async () => {
    const { repo, upper } = await ready();
    await expect(repo.updateSettings({ schedule: { '2': 'no-such-routine' } })).rejects.toMatchObject({ code: 'VALIDATION', field: 'schedule' });
    await expect(repo.updateSettings({ schedule: { '8': upper.id } as never })).rejects.toMatchObject({ code: 'VALIDATION', field: 'schedule' });
    expect((await repo.getSettings()).schedule).toEqual({});
  });

  it('keeps other settings edits working when a planned routine was deleted', async () => {
    const { repo, upper } = await ready();
    await repo.updateSettings({ schedule: { '2': upper.id } });
    await repo.deleteRoutine(upper.id);
    expect(await repo.scheduledRoutine()).toBeNull();
    await expect(repo.updateSettings({ restAlert: true })).resolves.toMatchObject({ restAlert: true });
  });

  it('starts today’s planned routine', async () => {
    const { repo, upper } = await ready();
    await repo.updateSettings({ schedule: { '2': upper.id } });
    const planned = await repo.scheduledRoutine();
    const w = await repo.startFromRoutine(planned!.id);
    expect(w).toMatchObject({ routineId: upper.id, routineName: 'Upper A', state: 'active' });
    expect(w.entries[0].sets).toHaveLength(3);
  });

  it('applies a plan pulled from another phone, dropping invalid keys', async () => {
    const { repo, driver } = await ready();
    const s = await repo.getSettings();
    await driver.transaction((tx) =>
      applySettings(tx, 'device', { ...s, schedule: { '3': 'routine-from-cloud', '9': 'bad', '4': '' } }),
    );
    expect((await repo.getSettings()).schedule).toEqual({ '3': 'routine-from-cloud' });
    // Not on this phone yet, so it reads as a rest day rather than failing.
    expect(await repo.scheduledRoutine('2026-12-01')).toBeNull();
  });
});
