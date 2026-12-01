// T018 — catalog seeding by stable ID (data-model.md exercise.id, exercise.source_id;
// profile.catalog_version; FR-017, research R4/R6).
import type { Exercise } from '../domain/types';
import type { SqlDriver } from './driver';

export type CatalogFile = {
  source: string;
  revision: string;
  sha256: string;
  count: number;
  exercises: Exercise[];
};

/** Seeds or upgrades the catalog in one transaction when the bundled revision changes. */
export async function seedCatalog(driver: SqlDriver, catalog: CatalogFile): Promise<boolean> {
  const profile = await driver.get<{ catalog_version: string | null }>('SELECT catalog_version FROM profile');
  if (profile?.catalog_version === catalog.revision) return false;
  await driver.transaction(async (tx) => {
    for (const e of catalog.exercises) {
      await tx.run(
        `INSERT INTO exercise (id, source_id, name, logging_type, category, equipment, primary_muscles, secondary_muscles, instructions, name_key)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, lower(replace(replace(?, ' ', ''), char(9), '')))
         ON CONFLICT (id) DO UPDATE SET source_id = excluded.source_id, name = excluded.name, name_key = excluded.name_key,
           logging_type = excluded.logging_type, category = excluded.category, equipment = excluded.equipment,
           primary_muscles = excluded.primary_muscles, secondary_muscles = excluded.secondary_muscles,
           instructions = excluded.instructions`,
        [
          e.id,
          e.sourceId,
          e.name,
          e.loggingType,
          e.category,
          e.equipment,
          JSON.stringify(e.primaryMuscles),
          JSON.stringify(e.secondaryMuscles),
          e.instructions,
          e.name,
        ],
      );
    }
    await tx.run('UPDATE profile SET catalog_version = ?', [catalog.revision]);
  });
  return true;
}
