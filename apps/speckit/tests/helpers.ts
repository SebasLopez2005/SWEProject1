// Shared test setup: a repository on node:sqlite with deterministic clock and IDs.
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Repository, type RepositoryDeps } from '../src/data/repository';
import type { CatalogFile } from '../src/data/catalog';
import { createNodeDriver } from './nodeDriver';

export const CATALOG: CatalogFile = {
  source: 'test fixture',
  revision: 'test-rev-1',
  sha256: 'n/a',
  count: 5,
  exercises: [
    { id: 'ex-bench', sourceId: 'Barbell_Bench_Press', name: 'Barbell Bench Press - Medium Grip', loggingType: 'weight_reps', category: 'strength', equipment: 'barbell', primaryMuscles: ['chest'], secondaryMuscles: ['shoulders', 'triceps'], instructions: 'Lie on the bench.' },
    { id: 'ex-squat', sourceId: 'Barbell_Squat', name: 'Barbell Squat', loggingType: 'weight_reps', category: 'strength', equipment: 'barbell', primaryMuscles: ['quadriceps'], secondaryMuscles: ['glutes'], instructions: '' },
    { id: 'ex-pushup', sourceId: 'Pushups', name: 'Pushups', loggingType: 'reps', category: 'strength', equipment: 'body only', primaryMuscles: ['chest'], secondaryMuscles: [], instructions: '' },
    { id: 'ex-plank', sourceId: 'Plank', name: 'Plank', loggingType: 'seconds', category: 'strength', equipment: 'body only', primaryMuscles: ['abdominals'], secondaryMuscles: [], instructions: '' },
    { id: 'ex-incline', sourceId: 'Incline_Bench', name: 'Barbell Incline Bench Press', loggingType: 'weight_reps', category: 'strength', equipment: 'barbell', primaryMuscles: ['chest'], secondaryMuscles: [], instructions: '' },
  ],
};

export type TestClock = { now: number; advance(ms: number): void };

export function makeDeps(clock: TestClock, prefix = 'id'): RepositoryDeps {
  let n = 0;
  return {
    now: () => clock.now,
    uuid: () => `${prefix}-${String(++n).padStart(4, '0')}`,
    timezone: () => 'America/Chicago',
    emit: () => undefined,
  };
}

export function makeClock(start = new Date(2026, 10, 30, 9, 0).getTime()): TestClock {
  const c = { now: start, advance(ms: number) { c.now += ms; } };
  return c;
}

export function tempDbPath(): string {
  return join(mkdtempSync(join(tmpdir(), 'speckit-')), 'app.db');
}

/** Opens (or reopens) a repository on a database file, seeded with the test catalog. */
export async function openRepo(path = ':memory:', clock = makeClock(), prefix = 'id') {
  const driver = createNodeDriver(path);
  const repo = await Repository.open(driver, makeDeps(clock, prefix), CATALOG);
  return { repo, driver, clock };
}
