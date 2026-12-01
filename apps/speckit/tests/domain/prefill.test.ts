// T027 — ad hoc prefill (FR-006).
import { describe, expect, it } from 'vitest';
import { prefillAdHoc, prefillPlanned } from '../../src/domain/prefill';

const done = (loadTenths: number | null, unit: 'kg' | 'lb' | null, reps: number | null, seconds: number | null = null) => ({
  state: 'done' as const,
  actualLoadTenths: loadTenths,
  actualUnit: unit,
  actualReps: reps,
  actualSeconds: seconds,
  actualRir: null,
});

describe('prefillAdHoc', () => {
  it('copies the previous done set in the entry first', () => {
    const r = prefillAdHoc({ loggingType: 'weight_reps', entryUnit: 'kg', entrySets: [done(600, 'kg', 8), done(625, 'kg', 6)], latestPrevious: done(500, 'kg', 10) });
    expect(r).toEqual({ loadTenths: 625, unit: 'kg', reps: 6, seconds: null, rir: null });
  });

  it('falls back to the latest completed working set of the exercise', () => {
    const r = prefillAdHoc({ loggingType: 'weight_reps', entryUnit: 'kg', entrySets: [], latestPrevious: done(600, 'kg', 8) });
    expect(r).toEqual({ loadTenths: 600, unit: 'kg', reps: 8, seconds: null, rir: null });
  });

  it('is empty with no history', () => {
    const r = prefillAdHoc({ loggingType: 'weight_reps', entryUnit: 'kg', entrySets: [], latestPrevious: null });
    expect(r).toEqual({ loadTenths: null, unit: 'kg', reps: null, seconds: null, rir: null });
  });

  it('converts a suggestion recorded in the other unit to the entry unit', () => {
    const r = prefillAdHoc({ loggingType: 'weight_reps', entryUnit: 'kg', entrySets: [], latestPrevious: done(1323, 'lb', 8) });
    expect(r.loadTenths).toBe(600);
    expect(r.unit).toBe('kg');
  });

  it('only copies fields of the logging type', () => {
    expect(prefillAdHoc({ loggingType: 'reps', entryUnit: 'kg', entrySets: [done(null, null, 15)], latestPrevious: null })).toEqual({
      loadTenths: null,
      unit: 'kg',
      reps: 15,
      seconds: null,
      rir: null,
    });
    expect(prefillAdHoc({ loggingType: 'seconds', entryUnit: 'kg', entrySets: [done(null, null, null, 45)], latestPrevious: null }).seconds).toBe(45);
  });

  it('ignores pending and skipped rows', () => {
    const pending = { ...done(999, 'kg', 1), state: 'pending' as const };
    const r = prefillAdHoc({ loggingType: 'weight_reps', entryUnit: 'kg', entrySets: [done(600, 'kg', 8), pending], latestPrevious: null });
    expect(r.loadTenths).toBe(600);
  });
});

// T044 — planned-row prefill (FR-006, clarification 1).

describe('prefillPlanned', () => {
  const target = (t: Partial<{ reps: number; seconds: number; load: number; unit: 'kg' | 'lb' }>) => ({
    targetReps: t.reps ?? null,
    targetSeconds: t.seconds ?? null,
    targetLoadTenths: t.load ?? null,
    targetUnit: t.unit ?? null,
  });

  it('uses the routine target when it has a load', () => {
    expect(prefillPlanned({ loggingType: 'weight_reps', entryUnit: 'kg', target: target({ reps: 12, load: 600, unit: 'kg' }), latestPrevious: done(700, 'kg', 5) })).toEqual({
      loadTenths: 600,
      unit: 'kg',
      reps: 12,
      seconds: null,
      rir: null,
    });
  });

  it('takes the load from the latest completed working set when the target has none', () => {
    const r = prefillPlanned({ loggingType: 'weight_reps', entryUnit: 'kg', target: target({ reps: 12 }), latestPrevious: done(575, 'kg', 10) });
    expect(r).toMatchObject({ loadTenths: 575, reps: 12 });
  });

  it('converts a target load in the other unit', () => {
    const r = prefillPlanned({ loggingType: 'weight_reps', entryUnit: 'kg', target: target({ reps: 5, load: 1323, unit: 'lb' }), latestPrevious: null });
    expect(r.loadTenths).toBe(600);
  });

  it('uses the time target for timed exercises', () => {
    expect(prefillPlanned({ loggingType: 'seconds', entryUnit: 'kg', target: target({ seconds: 45 }), latestPrevious: null }).seconds).toBe(45);
  });
});
