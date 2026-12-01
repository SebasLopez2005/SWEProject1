// T067 — changing the preferred unit never rewrites stored sets (SC-007, FR-028, FR-029), and a
// row's unit switch changes only the entry's unit for later rows (FR-031).
import { describe, expect, it } from 'vitest';
import { openRepo } from '../helpers';
import { validateOperation } from '../schema';

describe('units', () => {
  it('switching settings.unit five times leaves stored loads and units unchanged', async () => {
    const { repo, driver } = await openRepo();
    await repo.updateSettings({ unit: 'kg' });
    const w = await repo.startWorkout();
    const e = (await repo.addEntry(w.id, 'ex-bench')).entries[0].id;
    await repo.recordSet(e, null, { loadTenths: 600, unit: 'kg', reps: 8 });
    await repo.recordSet(e, null, { loadTenths: 1325, unit: 'lb', reps: 5 });
    const before = await driver.all('SELECT id, actual_load_tenths, actual_unit FROM set_row ORDER BY position');
    for (let i = 0; i < 5; i++) {
      await repo.updateSettings({ unit: 'lb' });
      await repo.updateSettings({ unit: 'kg' });
    }
    expect(await driver.all('SELECT id, actual_load_tenths, actual_unit FROM set_row ORDER BY position')).toEqual(before);
  });

  it('setEntryUnit changes the entry unit and queues the workout', async () => {
    const { repo } = await openRepo();
    await repo.updateSettings({ unit: 'kg' });
    const w = await repo.startWorkout();
    const e = (await repo.addEntry(w.id, 'ex-bench')).entries[0].id;
    await repo.recordSet(e, null, { loadTenths: 600, unit: 'kg', reps: 8 });
    const view = await repo.setEntryUnit(e, 'lb');
    expect(view.entries[0].unit).toBe('lb');
    expect(view.entries[0].sets[0].actualUnit).toBe('kg');
    const ops = await repo.pendingOperations();
    expect(validateOperation(ops[ops.length - 1])).toBe(true);
  });

  it('rejects an unknown unit and a finished workout', async () => {
    const { repo } = await openRepo();
    await repo.updateSettings({ unit: 'kg' });
    const w = await repo.startWorkout();
    const e = (await repo.addEntry(w.id, 'ex-bench')).entries[0].id;
    await expect(repo.setEntryUnit(e, 'st' as never)).rejects.toThrow();
    await repo.recordSet(e, null, { loadTenths: 600, unit: 'kg', reps: 8 });
    await repo.finishWorkout(w.id);
    await expect(repo.setEntryUnit(e, 'lb')).rejects.toThrow(/finished/);
  });
});
