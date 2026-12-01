// T017 — validators for data-model.md set_row.actual_reps, set_row.actual_seconds,
// set_row.actual_rir, set_row.target_rir_min/max, routine.name, routine_item.set_count,
// routine_item.rest_s and settings.default_rest_s (FR-005, FR-019, FR-020, FR-026).
import { MAX_LOAD_TENTHS } from './units';
import type { Actuals, LoggingType, RestMode, Unit, ValidationResult } from './types';

const OK: ValidationResult = { ok: true };
const fail = (field: string, message: string): ValidationResult => ({ ok: false, field, message });
const isWhole = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n);

export const LIMITS = {
  reps: [1, 999],
  rir: [0, 5],
  setCount: [1, 20],
  rest: [15, 600],
  nameLength: [1, 60],
} as const;

function checkRir(value: number | null | undefined, field: string): ValidationResult {
  if (value == null) return OK;
  if (!isWhole(value) || value < LIMITS.rir[0] || value > LIMITS.rir[1]) {
    return fail(field, 'RIR must be a whole number from 0 to 5.');
  }
  return OK;
}

function checkReps(value: number | null | undefined, field = 'reps'): ValidationResult {
  if (!isWhole(value) || value < LIMITS.reps[0] || value > LIMITS.reps[1]) {
    return fail(field, 'Reps must be a whole number from 1 to 999.');
  }
  return OK;
}

function checkSeconds(value: number | null | undefined, field = 'seconds'): ValidationResult {
  if (!isWhole(value) || value < 1) return fail(field, 'Seconds must be a whole number of at least 1.');
  return OK;
}

function checkLoad(tenths: number | null | undefined, unit: Unit | null | undefined, field = 'load'): ValidationResult {
  const u = unit ?? 'kg';
  if (!isWhole(tenths) || tenths < 0 || tenths > MAX_LOAD_TENTHS) {
    return fail(field, `Weight must be from 0 to 999.9 ${u}.`);
  }
  if (!unit) return fail('unit', 'Choose kg or lb.');
  return OK;
}

/** Validates the actual values of a set for the exercise's logging type (FR-003–FR-005). */
export function validateActual(type: LoggingType, a: Actuals): ValidationResult {
  if (type === 'weight_reps') {
    const load = checkLoad(a.loadTenths, a.unit);
    if (!load.ok) return load;
    const reps = checkReps(a.reps);
    if (!reps.ok) return reps;
    return checkRir(a.rir, 'rir');
  }
  if (type === 'reps') {
    const reps = checkReps(a.reps);
    if (!reps.ok) return reps;
    return checkRir(a.rir, 'rir');
  }
  const seconds = checkSeconds(a.seconds);
  if (!seconds.ok) return seconds;
  if (a.rir != null) return fail('rir', 'RIR applies only to reps-based sets.');
  return OK;
}

/** Comparison key for names: case-folded with all spaces removed (FR-019). */
export function normalizeName(name: string): string {
  return name.replace(/\s+/g, '').toLocaleLowerCase();
}

export function validateRoutineName(name: string): ValidationResult {
  const n = name.trim();
  if (n.length < LIMITS.nameLength[0]) return fail('name', 'Enter a name.');
  if (n.length > LIMITS.nameLength[1]) return fail('name', 'Names can be up to 60 characters.');
  return OK;
}

export type RoutineItemInput = {
  setCount: number;
  targetReps?: number | null;
  targetSeconds?: number | null;
  targetLoadTenths?: number | null;
  targetUnit?: Unit | null;
  targetRirMin?: number | null;
  targetRirMax?: number | null;
  restMode: RestMode;
  restSeconds?: number | null;
};

export function validateRest(seconds: number | null | undefined, field: string): ValidationResult {
  if (!isWhole(seconds) || seconds < LIMITS.rest[0] || seconds > LIMITS.rest[1]) {
    return fail(field, 'Rest must be from 15 to 600 seconds.');
  }
  return OK;
}

export function validateRoutineItem(type: LoggingType, item: RoutineItemInput): ValidationResult {
  if (!isWhole(item.setCount) || item.setCount < LIMITS.setCount[0] || item.setCount > LIMITS.setCount[1]) {
    return fail('setCount', 'Sets must be from 1 to 20.');
  }
  if (type === 'seconds') {
    const s = checkSeconds(item.targetSeconds, 'targetSeconds');
    if (!s.ok) return s;
  } else {
    const r = checkReps(item.targetReps, 'targetReps');
    if (!r.ok) return r;
  }
  if (item.targetLoadTenths != null) {
    if (type !== 'weight_reps') return fail('targetLoad', 'Only weight-based exercises take a load.');
    const l = checkLoad(item.targetLoadTenths, item.targetUnit, 'targetLoad');
    if (!l.ok) return l;
  }
  const min = checkRir(item.targetRirMin, 'targetRir');
  if (!min.ok) return min;
  const max = checkRir(item.targetRirMax, 'targetRir');
  if (!max.ok) return max;
  if (item.targetRirMin != null && item.targetRirMax != null && item.targetRirMin > item.targetRirMax) {
    return fail('targetRir', 'The lower RIR must not be above the upper RIR.');
  }
  if ((item.targetRirMin != null || item.targetRirMax != null) && type === 'seconds') {
    return fail('targetRir', 'RIR applies only to reps-based sets.');
  }
  if (item.restMode === 'custom') return validateRest(item.restSeconds, 'restSeconds');
  return OK;
}

export function validateDefaultRest(seconds: number): ValidationResult {
  return validateRest(seconds, 'defaultRestSeconds');
}
