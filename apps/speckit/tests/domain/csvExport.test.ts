// T412 — CSV quoting and the export files (SC-503).
import { describe, expect, it } from 'vitest';
import { parseCsv, toCsv } from '../../src/domain/csv';
import { openRepo } from '../helpers';

describe('csv', () => {
  it('quotes commas, quotes and new lines, with a BOM and CRLF', () => {
    const text = toCsv(['a', 'b'], [['x, y', 'say "hi"'], ['line\nbreak', null]]);
    expect(text.startsWith('﻿')).toBe(true);
    expect(text).toContain('"x, y","say ""hi"""\r\n');
    expect(parseCsv(text)).toEqual([['a', 'b'], ['x, y', 'say "hi"'], ['line\nbreak', '']]);
  });
});

describe('export', () => {
  it('one row per set, original units, targets apart from actuals; bodyweight only when chosen', async () => {
    const { repo } = await openRepo();
    await repo.updateSettings({ unit: 'kg' });
    const w = await repo.startWorkout({ date: '2026-11-20' });
    const e = (await repo.addEntry(w.id, 'ex-bench')).entries[0].id;
    await repo.recordSet(e, null, { loadTenths: 2250, unit: 'lb', reps: 5 });
    await repo.recordSet(e, null, { loadTenths: 1000, unit: 'kg', reps: 4 });
    await repo.finishWorkout(w.id);
    await repo.saveBodyweight({ date: '2026-11-20', loadTenths: 800, unit: 'kg' });
    const files = await repo.buildExport({ from: '2026-11-01', to: '2026-11-30', sets: true, reports: true, bodyweight: false }, 'kg', '2026-12-01');
    expect(files.map((f) => f.name)).toEqual(['sets.csv', 'monthly.csv']);
    const sets = parseCsv(files[0].content);
    expect(sets).toHaveLength(3);
    const h = sets[0];
    const row = (i: number) => Object.fromEntries(h.map((k, j) => [k, sets[i][j]]));
    expect(row(1)).toMatchObject({ workout_id: w.id, phase: 'working', state: 'done', actual_load: '225', actual_unit: 'lb', actual_reps: '5', target_reps: '' });
    expect(row(2)).toMatchObject({ actual_load: '100', actual_unit: 'kg' });
    const monthly = parseCsv(files[1].content);
    expect(monthly[1].slice(0, 4)).toEqual(['2026-11', 'no', '1', '2']);
    const withBw = await repo.buildExport({ from: null, to: '2026-11-30', sets: false, reports: false, bodyweight: true }, 'kg', '2026-12-01');
    expect(parseCsv(withBw[0].content)).toEqual([['date', 'weight', 'unit'], ['2026-11-20', '80', 'kg']]);
  });
});
