// T402, T404, T407, T410 — P5 records (specs/005-goals-export/data-model.md): goals, bodyweight
// readings and the settings snapshot, plus a single place that builds any record's outbox
// payload so the repository and the sync engine send identical snapshots (research R38).
import type { Unit } from '../domain/types';
import type { SqlDriver } from './driver';
import { loadRoutines, routinePayload } from './routines';

export type Goal = { id: string; exerciseId: string; exerciseName: string; targetLoadTenths: number; targetUnit: Unit; minReps: number; deadline: string | null; createdAt: number };
export type BodyweightReading = { id: string; date: string; loadTenths: number; unit: Unit };
export type Reminders = { enabled: boolean; weekdays: number[]; time: string };
/** Weekly plan: Expo weekday ("1" = Sunday … "7" = Saturday) → routine id. Missing days are rest days. */
export type Schedule = Partial<Record<'1' | '2' | '3' | '4' | '5' | '6' | '7', string>>;
export type BodyweightTarget = { loadTenths: number; unit: Unit; date: string | null } | null;

type GoalRow = { id: string; exercise_id: string; name: string; target_load_tenths: number; target_unit: Unit; min_reps: number; deadline: string | null; created_at: number };

export async function listGoals(db: SqlDriver, owner: string): Promise<Goal[]> {
  const rows = await db.all<GoalRow>(
    `SELECT g.id, g.exercise_id, x.name, g.target_load_tenths, g.target_unit, g.min_reps, g.deadline, g.created_at
       FROM goal g JOIN exercise x ON x.id = g.exercise_id WHERE g.owner_id = ? ORDER BY g.created_at, g.id`,
    [owner],
  );
  return rows.map((r) => ({
    id: r.id,
    exerciseId: r.exercise_id,
    exerciseName: r.name,
    targetLoadTenths: r.target_load_tenths,
    targetUnit: r.target_unit,
    minReps: r.min_reps,
    deadline: r.deadline,
    createdAt: r.created_at,
  }));
}

export async function listBodyweight(db: SqlDriver, owner: string): Promise<BodyweightReading[]> {
  const rows = await db.all<{ id: string; reading_date: string; load_tenths: number; unit: Unit }>(
    'SELECT id, reading_date, load_tenths, unit FROM bodyweight WHERE owner_id = ? ORDER BY reading_date, created_at, id',
    [owner],
  );
  return rows.map((r) => ({ id: r.id, date: r.reading_date, loadTenths: r.load_tenths, unit: r.unit }));
}

export type SettingsRowFull = {
  unit: Unit | null;
  show_equivalent: number;
  text_scale: number;
  default_rest_s: number;
  body_figure: 'male' | 'female';
  bw_target_tenths: number | null;
  bw_target_unit: Unit | null;
  bw_target_date: string | null;
  reminders_enabled: number;
  reminder_days: string;
  reminder_time: string;
  rest_alert: number;
  schedule: string;
};

/** Keeps only weekday keys 1–7 with non-empty string ids; anything else is dropped. */
export function cleanSchedule(v: unknown): Schedule {
  const out: Schedule = {};
  if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
  for (const [k, id] of Object.entries(v as Record<string, unknown>)) {
    if (/^[1-7]$/.test(k) && typeof id === 'string' && id.length > 0 && id.length <= 100) out[k as keyof Schedule] = id;
  }
  return out;
}

export function parseSchedule(json: string | null | undefined): Schedule {
  try {
    return cleanSchedule(JSON.parse(json ?? '{}'));
  } catch {
    return {};
  }
}

export function parseDays(json: string): number[] {
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v.filter((d): d is number => Number.isInteger(d) && d >= 1 && d <= 7).sort((a, b) => a - b) : [];
  } catch {
    return [];
  }
}

export function settingsPayloadFromRow(r: SettingsRowFull) {
  return {
    unit: r.unit,
    showEquivalent: r.show_equivalent === 1,
    textScale: r.text_scale,
    defaultRestSeconds: r.default_rest_s,
    bodyFigure: r.body_figure ?? 'male',
    bodyweightTarget: r.bw_target_tenths && r.bw_target_unit ? { loadTenths: r.bw_target_tenths, unit: r.bw_target_unit, date: r.bw_target_date } : null,
    reminders: { enabled: r.reminders_enabled === 1, weekdays: parseDays(r.reminder_days), time: r.reminder_time },
    restAlert: r.rest_alert === 1,
    schedule: parseSchedule(r.schedule),
  };
}

/** Current snapshot of any record for the outbox, or a tombstone when it no longer exists. */
export async function snapshotPayload(tx: SqlDriver, owner: string, type: string, id: string): Promise<Record<string, unknown> | null> {
  if (type === 'routine') {
    const [r] = await loadRoutines(tx, owner, id);
    return r ? routinePayload(r) : { deleted: true };
  }
  if (type === 'settings') {
    const s = await tx.get<SettingsRowFull>('SELECT * FROM settings WHERE owner_id = ?', [owner]);
    return s ? settingsPayloadFromRow(s) : null;
  }
  if (type === 'exercise') {
    const r = await tx.get<{ name: string; logging_type: string; primary_muscles: string; secondary_muscles: string; archived: number; ever_used: number }>(
      'SELECT name, logging_type, primary_muscles, secondary_muscles, archived, ever_used FROM exercise WHERE id = ? AND custom = 1',
      [id],
    );
    return r
      ? {
          name: r.name,
          loggingType: r.logging_type,
          primaryMuscles: JSON.parse(r.primary_muscles),
          secondaryMuscles: JSON.parse(r.secondary_muscles),
          archived: r.archived === 1,
          everUsed: r.ever_used === 1,
        }
      : { deleted: true };
  }
  if (type === 'goal') {
    const g = await tx.get<GoalRow>('SELECT g.*, \'\' AS name FROM goal g WHERE g.id = ? AND g.owner_id = ?', [id, owner]);
    return g ? goalPayload(g) : { deleted: true };
  }
  if (type === 'bodyweight') {
    const b = await tx.get<{ reading_date: string; load_tenths: number; unit: Unit }>('SELECT reading_date, load_tenths, unit FROM bodyweight WHERE id = ? AND owner_id = ?', [id, owner]);
    return b ? { date: b.reading_date, loadTenths: b.load_tenths, unit: b.unit } : { deleted: true };
  }
  return null;
}

export function goalPayload(g: { exercise_id: string; target_load_tenths: number; target_unit: Unit; min_reps: number; deadline: string | null }) {
  return { exerciseId: g.exercise_id, targetLoadTenths: g.target_load_tenths, targetUnit: g.target_unit, minReps: g.min_reps, deadline: g.deadline };
}

// ---- remote application (sync/apply.ts) -------------------------------------------------

export async function applyGoal(tx: SqlDriver, owner: string, id: string, p: { exerciseId: string; targetLoadTenths: number; targetUnit: Unit; minReps: number; deadline?: string | null }, now: number) {
  await tx.run(
    `INSERT INTO goal (id, owner_id, exercise_id, target_load_tenths, target_unit, min_reps, deadline, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET exercise_id = excluded.exercise_id, target_load_tenths = excluded.target_load_tenths,
       target_unit = excluded.target_unit, min_reps = excluded.min_reps, deadline = excluded.deadline`,
    [id, owner, p.exerciseId, p.targetLoadTenths, p.targetUnit, p.minReps, p.deadline ?? null, now],
  );
}

export async function applyBodyweight(tx: SqlDriver, owner: string, id: string, p: { date: string; loadTenths: number; unit: Unit }, now: number) {
  await tx.run(
    `INSERT INTO bodyweight (id, owner_id, reading_date, load_tenths, unit, created_at) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET reading_date = excluded.reading_date, load_tenths = excluded.load_tenths, unit = excluded.unit`,
    [id, owner, p.date, p.loadTenths, p.unit, now],
  );
}

/** Done working sets of one weighted exercise in any of the owner's workouts (research R37). */
export async function goalSets(db: SqlDriver, owner: string, exerciseId: string) {
  const rows = await db.all<{ workout_id: string; workout_date: string; actual_load_tenths: number; actual_unit: Unit; actual_reps: number }>(
    `SELECT w.id AS workout_id, w.workout_date, s.actual_load_tenths, s.actual_unit, s.actual_reps
       FROM workout w JOIN entry e ON e.workout_id = w.id JOIN set_row s ON s.entry_id = e.id
      WHERE w.owner_id = ? AND e.exercise_id = ? AND s.state = 'done' AND s.phase = 'working'
        AND s.actual_load_tenths IS NOT NULL AND s.actual_unit IS NOT NULL AND s.actual_reps IS NOT NULL`,
    [owner, exerciseId],
  );
  return rows.map((r) => ({ workoutId: r.workout_id, date: r.workout_date, loadTenths: r.actual_load_tenths, unit: r.actual_unit, reps: r.actual_reps }));
}
