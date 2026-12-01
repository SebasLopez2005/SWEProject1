// T007 — calendar dates (FR-011, Constitution IV).
import { describe, expect, it } from 'vitest';
import { addDays, formatDayDate, isFutureDate, isValidDateString, toDateString, todayLocal } from '../../src/domain/dates';

describe('dates', () => {
  it('formats a local date as YYYY-MM-DD', () => {
    expect(toDateString(new Date(2026, 10, 3, 23, 59))).toBe('2026-11-03');
    expect(toDateString(new Date(2026, 0, 1, 0, 0))).toBe('2026-01-01');
  });

  it('today uses the device-local calendar day', () => {
    expect(todayLocal(new Date(2026, 10, 30, 22, 0))).toBe('2026-11-30');
  });

  it('validates real calendar dates only', () => {
    expect(isValidDateString('2026-11-30')).toBe(true);
    expect(isValidDateString('2026-02-30')).toBe(false);
    expect(isValidDateString('2026-11-3')).toBe(false);
    expect(isValidDateString('not a date')).toBe(false);
  });

  it('rejects future dates relative to today, allows today and the past', () => {
    expect(isFutureDate('2026-12-01', '2026-11-30')).toBe(true);
    expect(isFutureDate('2026-11-30', '2026-11-30')).toBe(false);
    expect(isFutureDate('2025-01-01', '2026-11-30')).toBe(false);
  });

  it('a stored date string never shifts with timezone (pure string comparison)', () => {
    // Constitution IV: dates are strings, so no Date parsing is involved in comparisons.
    expect(isFutureDate('2026-11-30', '2026-11-29')).toBe(true);
  });
});


describe('earlier-date stepper helpers', () => {
  it('steps calendar days across month and year ends', () => {
    expect(addDays('2026-12-01', -1)).toBe('2026-11-30');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
    expect(addDays('2026-11-27', 3)).toBe('2026-11-30');
  });
  it('names the weekday', () => {
    expect(formatDayDate('2026-11-27')).toBe('Fri, Nov 27');
  });
});
