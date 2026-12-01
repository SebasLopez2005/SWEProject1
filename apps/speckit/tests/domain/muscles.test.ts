// T221 — every catalog muscle maps to a figure region or the text list (research R29).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { figureData, MUSCLE_TO_SLUGS, muscleSummary } from '../../src/domain/muscles';

describe('muscle mapping', () => {
  it('covers every muscle in the bundled catalog', () => {
    const catalog = JSON.parse(readFileSync(join(__dirname, '../../assets/catalog/exercises.json'), 'utf8')) as {
      exercises: { primaryMuscles: string[]; secondaryMuscles: string[] }[];
    };
    const used = new Set(catalog.exercises.flatMap((e) => [...e.primaryMuscles, ...e.secondaryMuscles]));
    for (const m of used) expect(Object.keys(MUSCLE_TO_SLUGS)).toContain(m);
  });

  it('gives primary regions intensity 2 and secondary 1, strongest wins', () => {
    expect(figureData(['chest'], ['shoulders', 'triceps'])).toEqual(
      expect.arrayContaining([
        { slug: 'chest', intensity: 2 },
        { slug: 'deltoids', intensity: 1 },
        { slug: 'triceps', intensity: 1 },
      ]),
    );
    expect(figureData(['lats'], ['middle back'])).toEqual([{ slug: 'upper-back', intensity: 2 }]);
  });

  it('lists muscles without a region in the text summary', () => {
    expect(figureData(['abductors'], [])).toEqual([]);
    expect(muscleSummary(['abductors'], ['glutes'])).toBe('Main: Abductors. Also: Glutes');
  });
});
