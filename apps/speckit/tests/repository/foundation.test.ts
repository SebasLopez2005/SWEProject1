// T010 — repository foundation (FR-013, FR-017, Constitution II).
import Ajv2020 from 'ajv/dist/2020';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { Repository } from '../../src/data/repository';
import { createNodeDriver } from '../nodeDriver';
import { CATALOG, makeClock, makeDeps, openRepo, tempDbPath } from '../helpers';

const schema = JSON.parse(
  readFileSync(join(__dirname, '../../specs/001-offline-workout-recording/contracts/outbox-operation.schema.json'), 'utf8'),
);
export const validateOperation = new Ajv2020({ strict: false, validateFormats: false }).compile(schema);

describe('repository foundation', () => {
  it('migrates once and is idempotent when reopened', async () => {
    const path = tempDbPath();
    const first = await openRepo(path);
    await first.driver.close();
    const second = await openRepo(path);
    const version = await second.driver.get<{ user_version: number }>('PRAGMA user_version');
    expect(version?.user_version).toBeGreaterThanOrEqual(1);
    const profile = await second.driver.get<{ owner_id: string; owner_kind: string }>('SELECT owner_id, owner_kind FROM profile');
    expect(profile).toEqual({ owner_id: 'device', owner_kind: 'device' });
  });

  it('seeds the catalog by stable ID and does not duplicate on reopen', async () => {
    const path = tempDbPath();
    const a = await openRepo(path);
    await a.driver.close();
    const b = await openRepo(path);
    const rows = await b.driver.all<{ id: string; logging_type: string }>('SELECT id, logging_type FROM exercise ORDER BY id');
    expect(rows).toHaveLength(CATALOG.exercises.length);
    expect(rows.find((r) => r.id === 'ex-plank')?.logging_type).toBe('seconds');
    const profile = await b.driver.get<{ catalog_version: string }>('SELECT catalog_version FROM profile');
    expect(profile?.catalog_version).toBe('test-rev-1');
  });

  it('a new catalog revision upserts by ID, keeping existing IDs', async () => {
    const path = tempDbPath();
    const a = await openRepo(path);
    await a.driver.close();
    const driver = createNodeDriver(path);
    const renamed = {
      ...CATALOG,
      revision: 'test-rev-2',
      exercises: CATALOG.exercises.map((e) => (e.id === 'ex-squat' ? { ...e, name: 'Barbell Back Squat' } : e)),
    };
    await Repository.open(driver, makeDeps(makeClock()), renamed);
    const squat = await driver.get<{ name: string }>("SELECT name FROM exercise WHERE id = 'ex-squat'");
    expect(squat?.name).toBe('Barbell Back Squat');
    const count = await driver.get<{ n: number }>('SELECT COUNT(*) AS n FROM exercise');
    expect(count?.n).toBe(CATALOG.exercises.length);
  });

  it('starts with no unit chosen and default settings', async () => {
    const { repo } = await openRepo();
    expect(await repo.getSettings()).toEqual({ unit: null, showEquivalent: true, textScale: 100, defaultRestSeconds: 120 });
  });

  it('a settings update writes exactly one outbox row with a schema-valid payload', async () => {
    const { repo, driver } = await openRepo();
    await repo.updateSettings({ unit: 'kg' });
    const rows = await driver.all<Record<string, unknown>>('SELECT * FROM outbox');
    expect(rows).toHaveLength(1);
    const op = await repo.pendingOperations();
    expect(op).toHaveLength(1);
    expect(op[0]).toMatchObject({ ownerId: 'device', aggregateType: 'settings', baseRevision: 0, localSeq: 1, timezone: 'America/Chicago' });
    expect(validateOperation(op[0])).toBe(true);
    await repo.updateSettings({ textScale: 150 });
    const ops = await repo.pendingOperations();
    expect(ops.map((o) => o.localSeq)).toEqual([1, 2]);
  });

  it('rejects invalid settings without writing anything', async () => {
    const { repo, driver } = await openRepo();
    await expect(repo.updateSettings({ defaultRestSeconds: 5 })).rejects.toMatchObject({ code: 'VALIDATION' });
    await expect(repo.updateSettings({ textScale: 100 })).rejects.toMatchObject({ code: 'VALIDATION', field: 'unit' });
    const n = await driver.get<{ n: number }>('SELECT COUNT(*) AS n FROM outbox');
    expect(n?.n).toBe(0);
  });

  it('an error thrown inside a transaction leaves no rows behind', async () => {
    const { driver } = await openRepo();
    await expect(
      driver.transaction(async (tx) => {
        await tx.run("INSERT INTO routine (id, owner_id, name, name_key, created_at, updated_at, revision) VALUES ('r1','device','A','a',0,0,0)");
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');
    const n = await driver.get<{ n: number }>('SELECT COUNT(*) AS n FROM routine');
    expect(n?.n).toBe(0);
  });
});
