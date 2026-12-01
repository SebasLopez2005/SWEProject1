// T030 — durability: confirmed sets survive closing and reopening the database; failed writes
// are never shown as recorded (SC-002, FR-012, FR-014).
import { describe, expect, it } from 'vitest';
import { Repository } from '../../src/data/repository';
import { createNodeDriver } from '../nodeDriver';
import { CATALOG, makeClock, makeDeps, tempDbPath } from '../helpers';

describe('durability', () => {
  it('20 recorded sets are all present after reopening, one reopen after each set', async () => {
    const path = tempDbPath();
    const clock = makeClock();
    let driver = createNodeDriver(path);
    let repo = await Repository.open(driver, makeDeps(clock, 'a'), CATALOG);
    await repo.updateSettings({ unit: 'kg' });
    const w = await repo.startWorkout();
    const entryId = (await repo.addEntry(w.id, 'ex-bench')).entries[0].id;

    for (let i = 1; i <= 20; i++) {
      await repo.recordSet(entryId, null, { loadTenths: 600, unit: 'kg', reps: (i % 10) + 1 });
      await driver.close(); // force-quit
      driver = createNodeDriver(path);
      repo = await Repository.open(driver, makeDeps(clock, `r${i}`), CATALOG);
    }
    const active = await repo.getActiveWorkout();
    expect(active?.id).toBe(w.id);
    expect(active?.entries[0].sets.filter((s) => s.state === 'done')).toHaveLength(20);
  });

  it('3 failed saves are not recorded, and the workout is unchanged', async () => {
    const path = tempDbPath();
    const clock = makeClock();
    const driver = createNodeDriver(path);
    const repo = await Repository.open(driver, makeDeps(clock), CATALOG);
    await repo.updateSettings({ unit: 'kg' });
    const w = await repo.startWorkout();
    const entryId = (await repo.addEntry(w.id, 'ex-bench')).entries[0].id;
    await repo.recordSet(entryId, null, { loadTenths: 600, unit: 'kg', reps: 8 });
    const opsBefore = (await repo.pendingOperations()).length;

    for (let i = 0; i < 3; i++) {
      driver.failNextWrite();
      await expect(repo.recordSet(entryId, null, { loadTenths: 600, unit: 'kg', reps: 8 })).rejects.toMatchObject({ code: 'STORAGE' });
    }
    const active = await repo.getActiveWorkout();
    expect(active?.entries[0].sets).toHaveLength(1);
    expect((await repo.pendingOperations()).length).toBe(opsBefore);
  });
});
