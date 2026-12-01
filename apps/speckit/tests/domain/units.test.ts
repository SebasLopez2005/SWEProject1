// T008 — units (FR-029, Constitution IV).
import { describe, expect, it } from 'vitest';
import {
  convertTenths,
  formatTenths,
  formatWeight,
  KG_PER_LB,
  LB_PER_KG,
  parseLoad,
  sumWeighted,
  toUnit,
} from '../../src/domain/units';

describe('units', () => {
  it('uses the 2.20462 factor', () => {
    expect(LB_PER_KG).toBe(2.20462);
    expect(KG_PER_LB).toBeCloseTo(1 / 2.20462, 12);
  });

  it('parses an entered load into integer tenths of the entered unit', () => {
    expect(parseLoad('60')).toBe(600);
    expect(parseLoad('62.5')).toBe(625);
    expect(parseLoad('0')).toBe(0);
    expect(parseLoad('999.9')).toBe(9999);
    expect(parseLoad('60,5')).toBe(605); // decimal comma from some keyboards
    expect(parseLoad('62.25')).toBeNull(); // more than one decimal
    expect(parseLoad('')).toBeNull();
    expect(parseLoad('abc')).toBeNull();
  });

  it('formats tenths without trailing .0', () => {
    expect(formatTenths(600)).toBe('60');
    expect(formatTenths(625)).toBe('62.5');
    expect(formatTenths(0)).toBe('0');
  });

  it('converts for display without rounding the stored value', () => {
    expect(toUnit(600, 'kg', 'lb')).toBeCloseTo(132.2772, 4);
    expect(toUnit(1323, 'lb', 'kg')).toBeCloseTo(60.0103, 4);
    expect(toUnit(600, 'kg', 'kg')).toBe(60);
  });

  it('formats a weight in the display unit to one decimal', () => {
    expect(formatWeight(600, 'kg', 'lb')).toBe('132.3 lb');
    expect(formatWeight(600, 'kg', 'kg')).toBe('60 kg');
    expect(formatWeight(1000, 'lb', 'kg')).toBe('45.4 kg');
  });

  it('Convert on a row rounds once to tenths of the new unit', () => {
    expect(convertTenths(600, 'kg', 'lb')).toBe(1323);
    expect(convertTenths(1323, 'lb', 'kg')).toBe(600);
  });

  it('sums unrounded converted values and rounds only the result', () => {
    // 3 x 0.1 kg in lb: each is 0.220462 lb; rounding each first would give 0.6.
    const total = sumWeighted(
      [
        { loadTenths: 1, unit: 'kg', reps: 1 },
        { loadTenths: 1, unit: 'kg', reps: 1 },
        { loadTenths: 1, unit: 'kg', reps: 1 },
      ],
      'lb',
    );
    expect(total).toBeCloseTo(0.661386, 6);
  });

  it('mixed-unit volume uses the display unit', () => {
    const total = sumWeighted(
      [
        { loadTenths: 600, unit: 'kg', reps: 8 },
        { loadTenths: 1323, unit: 'lb', reps: 8 },
      ],
      'kg',
    );
    expect(total).toBeCloseTo(960.083, 2);
  });
});
