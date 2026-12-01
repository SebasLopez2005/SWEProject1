// T009 — validation of every constrained field (FR-005, FR-019, FR-020, FR-026; data-model.md).
import { describe, expect, it } from 'vitest';
import {
  normalizeName,
  validateActual,
  validateDefaultRest,
  validateRoutineItem,
  validateRoutineName,
} from '../../src/domain/validation';

describe('validateActual (set_row actuals)', () => {
  it('weight_reps needs load 0–999.9 and reps 1–999', () => {
    expect(validateActual('weight_reps', { loadTenths: 600, unit: 'kg', reps: 8 }).ok).toBe(true);
    expect(validateActual('weight_reps', { loadTenths: 0, unit: 'kg', reps: 1 }).ok).toBe(true);
    expect(validateActual('weight_reps', { loadTenths: 9999, unit: 'lb', reps: 999 }).ok).toBe(true);
    const tooHeavy = validateActual('weight_reps', { loadTenths: 10000, unit: 'kg', reps: 8 });
    expect(tooHeavy).toMatchObject({ ok: false, field: 'load' });
    expect(validateActual('weight_reps', { loadTenths: null, unit: 'kg', reps: 8 })).toMatchObject({ ok: false, field: 'load' });
    expect(validateActual('weight_reps', { loadTenths: 600, unit: 'kg', reps: 0 })).toMatchObject({ ok: false, field: 'reps' });
    expect(validateActual('weight_reps', { loadTenths: 600, unit: 'kg', reps: 1000 })).toMatchObject({ ok: false, field: 'reps' });
    expect(validateActual('weight_reps', { loadTenths: 600, unit: 'kg', reps: 7.5 })).toMatchObject({ ok: false, field: 'reps' });
  });

  it('error messages state the allowed range in the entered unit', () => {
    const r = validateActual('weight_reps', { loadTenths: 10000, unit: 'lb', reps: 8 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.message).toContain('999.9 lb');
  });

  it('reps-only needs reps and ignores load', () => {
    expect(validateActual('reps', { reps: 15 }).ok).toBe(true);
    expect(validateActual('reps', { reps: null })).toMatchObject({ ok: false, field: 'reps' });
  });

  it('seconds needs a whole number of at least 1', () => {
    expect(validateActual('seconds', { seconds: 45 }).ok).toBe(true);
    expect(validateActual('seconds', { seconds: 0 })).toMatchObject({ ok: false, field: 'seconds' });
    expect(validateActual('seconds', { seconds: 1.5 })).toMatchObject({ ok: false, field: 'seconds' });
  });

  it('optional RIR is a whole number 0–5 (clarification 5)', () => {
    expect(validateActual('reps', { reps: 10, rir: 0 }).ok).toBe(true);
    expect(validateActual('reps', { reps: 10, rir: 5 }).ok).toBe(true);
    expect(validateActual('reps', { reps: 10, rir: null }).ok).toBe(true);
    expect(validateActual('reps', { reps: 10, rir: 6 })).toMatchObject({ ok: false, field: 'rir' });
    expect(validateActual('seconds', { seconds: 30, rir: 2 })).toMatchObject({ ok: false, field: 'rir' });
  });
});

describe('routine rules', () => {
  it('name is 1–60 characters after trimming', () => {
    expect(validateRoutineName('Upper A').ok).toBe(true);
    expect(validateRoutineName('   ').ok).toBe(false);
    expect(validateRoutineName('x'.repeat(60)).ok).toBe(true);
    expect(validateRoutineName('x'.repeat(61)).ok).toBe(false);
  });

  it('names compare ignoring case and spaces', () => {
    expect(normalizeName(' Upper  A ')).toBe(normalizeName('upper a'));
    expect(normalizeName('UpperA')).toBe(normalizeName('upper a'));
  });

  it('items need 1–20 sets, a target that matches the logging type, valid RIR range and rest', () => {
    const base = { setCount: 4, targetReps: 12, restMode: 'default' as const };
    expect(validateRoutineItem('weight_reps', base).ok).toBe(true);
    expect(validateRoutineItem('weight_reps', { ...base, setCount: 0 })).toMatchObject({ ok: false, field: 'setCount' });
    expect(validateRoutineItem('weight_reps', { ...base, setCount: 21 })).toMatchObject({ ok: false, field: 'setCount' });
    expect(validateRoutineItem('seconds', { ...base, targetReps: null, targetSeconds: 45 }).ok).toBe(true);
    expect(validateRoutineItem('seconds', base)).toMatchObject({ ok: false, field: 'targetSeconds' });
    expect(validateRoutineItem('weight_reps', { ...base, targetRirMin: 3, targetRirMax: 1 })).toMatchObject({ ok: false, field: 'targetRir' });
    expect(validateRoutineItem('weight_reps', { ...base, targetRirMin: 1, targetRirMax: 3 }).ok).toBe(true);
    expect(validateRoutineItem('weight_reps', { ...base, targetLoadTenths: 600, targetUnit: 'kg' }).ok).toBe(true);
    expect(validateRoutineItem('weight_reps', { ...base, restMode: 'custom', restSeconds: 10 })).toMatchObject({ ok: false, field: 'restSeconds' });
    expect(validateRoutineItem('weight_reps', { ...base, restMode: 'custom', restSeconds: 90 }).ok).toBe(true);
  });
});

describe('settings', () => {
  it('default rest is 15–600 seconds', () => {
    expect(validateDefaultRest(120).ok).toBe(true);
    expect(validateDefaultRest(14).ok).toBe(false);
    expect(validateDefaultRest(601).ok).toBe(false);
  });
});
