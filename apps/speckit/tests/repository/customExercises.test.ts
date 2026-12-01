// T217 — custom exercises (FR-309–FR-313, SC-304).
import { describe, expect, it } from 'vitest';
import { migrate } from '../../src/data/schema';
import { createNodeDriver } from '../nodeDriver';
import { openRepo, tempDbPath } from '../helpers';
import { validateOperation } from '../schema';

async function ready() {
  const ctx = await openRepo();
  await ctx.repo.updateSettings({ unit: 'kg' });
  return ctx;
}

describe('custom exercises', () => {
  it('creates one, finds it in search, and queues a valid exercise snapshot', async () => {
    const { repo } = await ready();
    const ex = await repo.saveCustomExercise({ name: 'Ring Dips', loggingType: 'reps', primaryMuscles: ['chest'], secondaryMuscles: ['triceps'] });
    expect(ex).toMatchObject({ name: 'Ring Dips', custom: true, archived: false, loggingType: 'reps' });
    expect((await repo.searchExercises({ text: 'ring' })).map((e) => e.id)).toContain(ex.id);
    const ops = await repo.pendingOperations();
    expect(ops[ops.length - 1]).toMatchObject({ aggregateType: 'exercise', aggregateId: ex.id });
    expect(validateOperation(ops[ops.length - 1])).toBe(true);
  });

  it('refuses names that clash with the catalog or own exercises, ignoring case and spaces (FR-310)', async () => {
    const { repo } = await ready();
    await expect(repo.saveCustomExercise({ name: 'barbell  squat', loggingType: 'weight_reps' })).rejects.toMatchObject({ code: 'DUPLICATE_NAME' });
    await repo.saveCustomExercise({ name: 'Ring Dips', loggingType: 'reps' });
    await expect(repo.saveCustomExercise({ name: 'RINGDIPS', loggingType: 'reps' })).rejects.toMatchObject({ code: 'DUPLICATE_NAME' });
  });

  it('locks the type after a set uses it and shows a rename everywhere (FR-312, SC-304)', async () => {
    const { repo } = await ready();
    const ex = await repo.saveCustomExercise({ name: 'Ring Dips', loggingType: 'reps' });
    const w = await repo.startWorkout();
    const e = (await repo.addEntry(w.id, ex.id)).entries[0].id;
    await repo.recordSet(e, null, { reps: 12 });
    await repo.finishWorkout(w.id);
    await expect(repo.saveCustomExercise({ id: ex.id, name: 'Ring Dips', loggingType: 'seconds' })).rejects.toMatchObject({ code: 'VALIDATION' });
    await repo.saveCustomExercise({ id: ex.id, name: 'Ring Dip', loggingType: 'reps' });
    expect((await repo.getWorkout(w.id)).entries[0].exercise.name).toBe('Ring Dip');
    expect((await repo.listHistory()).rows[0].names).toEqual(['Ring Dip']);
  });

  it('archives (hidden from search, kept in history), restores, and deletes only unused ones (FR-311)', async () => {
    const { repo } = await ready();
    const used = await repo.saveCustomExercise({ name: 'Sled Push', loggingType: 'seconds' });
    const w = await repo.startWorkout();
    const e = (await repo.addEntry(w.id, used.id)).entries[0].id;
    await repo.recordSet(e, null, { seconds: 30 });
    await repo.finishWorkout(w.id);
    await repo.setExerciseArchived(used.id, true);
    expect((await repo.searchExercises({ text: 'sled' })).map((x) => x.id)).not.toContain(used.id);
    expect((await repo.searchExercises({ text: 'sled', includeArchived: true })).map((x) => x.id)).toContain(used.id);
    expect(await repo.exerciseHistory(used.id)).toHaveLength(1);
    await expect(repo.deleteCustomExercise(used.id)).rejects.toMatchObject({ code: 'VALIDATION' });
    await repo.setExerciseArchived(used.id, false);
    expect((await repo.searchExercises({ text: 'sled' })).map((x) => x.id)).toContain(used.id);
    const unused = await repo.saveCustomExercise({ name: 'Unused Move', loggingType: 'reps' });
    await repo.deleteCustomExercise(unused.id);
    expect((await repo.searchExercises({ text: 'unused' })).length).toBe(0);
  });

  it("does not show another owner's custom exercises", async () => {
    const { repo, driver } = await ready();
    await driver.run(
      "INSERT INTO exercise (id, source_id, name, logging_type, category, equipment, owner_id, custom, name_key) VALUES ('other-x', 'custom:other-x', 'Secret Move', 'reps', 'custom', 'other', 'someone-else', 1, 'secretmove')",
    );
    expect(await repo.searchExercises({ text: 'secret' })).toEqual([]);
    await expect(repo.getExercise('other-x')).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});

describe('migration v5', () => {
  it('repairs a v4 database whose outbox still has the old type check', async () => {
    const path = tempDbPath();
    const driver = createNodeDriver(path);
    await migrate(driver, 4);
    // Simulate a development database that reached v4 before the outbox rebuild existed.
    await driver.exec(`
      DROP TABLE outbox;
      CREATE TABLE outbox (
        operation_id TEXT PRIMARY KEY, local_seq INTEGER NOT NULL, owner_id TEXT NOT NULL,
        aggregate_type TEXT NOT NULL CHECK (aggregate_type IN ('workout', 'routine', 'settings')),
        aggregate_id TEXT NOT NULL, base_revision INTEGER NOT NULL DEFAULT 0, schema_version INTEGER NOT NULL,
        timezone TEXT NOT NULL, payload TEXT NOT NULL, created_at INTEGER NOT NULL);
      CREATE UNIQUE INDEX outbox_seq ON outbox (owner_id, local_seq);
    `);
    await driver.close();
    const { repo } = await openRepo(path);
    const ex = await repo.saveCustomExercise({ name: 'Gymnastic Ring Dips', loggingType: 'reps', primaryMuscles: ['chest'] });
    expect(ex.custom).toBe(true);
  });
});
