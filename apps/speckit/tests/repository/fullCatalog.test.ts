// The Library and exercise picker list the whole bundled catalog. A default LIMIT of 200 used to
// cut the alphabetical list off at "Decline Dumbbell Triceps Extension".
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { CatalogFile } from '../../src/data/catalog';
import { Repository } from '../../src/data/repository';
import { makeClock, makeDeps } from '../helpers';
import { createNodeDriver } from '../nodeDriver';

const catalog = JSON.parse(readFileSync(join(__dirname, '../../assets/catalog/exercises.json'), 'utf8')) as CatalogFile;

async function open() {
  return Repository.open(createNodeDriver(':memory:'), makeDeps(makeClock()), catalog);
}

describe('full exercise catalog', () => {
  it('lists every bundled exercise, A to Z, when nothing is filtered', async () => {
    const repo = await open();
    const all = await repo.searchExercises({ text: '' });
    expect(all).toHaveLength(catalog.exercises.length);
    expect(all.length).toBeGreaterThan(800);
    const letters = new Set(all.map((e) => e.name[0].toUpperCase()));
    for (const l of ['A', 'D', 'E', 'L', 'S', 'W', 'Z']) expect(letters.has(l)).toBe(true);
    expect(all.at(-1)!.name.localeCompare('Decline Dumbbell Triceps Extension')).toBeGreaterThan(0);
  });

  it('still honours an explicit limit', async () => {
    const repo = await open();
    expect(await repo.searchExercises({ text: '', limit: 25 })).toHaveLength(25);
  });

  it('finds late-alphabet exercises by name and by muscle', async () => {
    const repo = await open();
    expect((await repo.searchExercises({ text: 'zottman' })).length).toBeGreaterThan(0);
    const calves = await repo.searchExercises({ text: '', muscle: 'calves' });
    expect(calves.some((e) => e.name.startsWith('Standing') || e.name.startsWith('Seated'))).toBe(true);
  });
});
