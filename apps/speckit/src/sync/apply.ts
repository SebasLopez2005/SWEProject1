// T126 — writes a cloud snapshot into the P1 tables (FR-213). Runs only inside the sync engine's
// transactions; the repository remains the only writer during normal use (plan.md).
import type { SqlDriver } from '../data/driver';
import { normalizeName } from '../domain/validation';
import { applyBodyweight, applyGoal, cleanSchedule, parseDays } from '../data/p5';
import type { Unit } from '../domain/types';
import type { SyncAggregateType } from './types';

type Uuid = () => string;

/** Thrown when a remote snapshot cannot be stored here; the engine turns it into a conflict. */
export class ApplyError extends Error {
  constructor(
    readonly kind: 'active' | 'rejected',
    message: string,
  ) {
    super(message);
  }
}

type SetPayload = {
  id: string;
  position: number;
  phase?: 'warmup' | 'working';
  state: 'pending' | 'done' | 'skipped';
  targetReps?: number | null;
  targetSeconds?: number | null;
  targetLoadTenths?: number | null;
  targetUnit?: string | null;
  targetRirMin?: number | null;
  targetRirMax?: number | null;
  actualLoadTenths?: number | null;
  actualUnit?: string | null;
  actualReps?: number | null;
  actualSeconds?: number | null;
  actualRir?: number | null;
  completedAt?: number | null;
};
type EntryPayload = {
  id: string;
  exerciseId: string;
  position: number;
  unit: string;
  restMode?: string;
  restSeconds?: number | null;
  sets: SetPayload[];
};
export type WorkoutPayload = {
  workoutDate: string;
  state: 'active' | 'finished';
  startedAt?: number | null;
  finishedAt?: number | null;
  routineId?: string | null;
  routineName?: string | null;
  entries: EntryPayload[];
};
export type RoutinePayload = {
  name: string;
  items: {
    exerciseId: string;
    position: number;
    setCount: number;
    targetReps?: number | null;
    targetSeconds?: number | null;
    targetLoadTenths?: number | null;
    targetUnit?: string | null;
    targetRirMin?: number | null;
    targetRirMax?: number | null;
    restMode?: string;
    restSeconds?: number | null;
  }[];
};
export type SettingsPayload = {
  unit: string | null;
  showEquivalent: boolean;
  textScale: number;
  defaultRestSeconds: number;
  bodyFigure?: string;
  bodyweightTarget?: { loadTenths: number; unit: Unit; date?: string | null } | null;
  reminders?: { enabled: boolean; weekdays: number[]; time: string };
  restAlert?: boolean;
  schedule?: Record<string, string>;
};
export type ExercisePayload = {
  name: string;
  loggingType: 'weight_reps' | 'reps' | 'seconds';
  primaryMuscles: string[];
  secondaryMuscles: string[];
  archived: boolean;
  everUsed: boolean;
};

const n = <T extends string | number>(v: T | null | undefined): T | null => (v === undefined ? null : v);

async function missingExercises(tx: SqlDriver, ids: string[]): Promise<string[]> {
  const missing: string[] = [];
  for (const id of new Set(ids)) if (!(await tx.get('SELECT 1 FROM exercise WHERE id = ?', [id]))) missing.push(id);
  return missing;
}

export async function applyWorkout(tx: SqlDriver, owner: string, id: string, p: WorkoutPayload) {
  if (p.state === 'active') {
    const other = await tx.get<{ id: string }>("SELECT id FROM workout WHERE owner_id = ? AND state = 'active' AND id <> ?", [owner, id]);
    if (other) throw new ApplyError('active', 'Another workout is in progress on this phone.');
  }
  const missing = await missingExercises(tx, p.entries.map((e) => e.exerciseId));
  if (missing.length) throw new ApplyError('rejected', 'Uses an exercise this phone does not have yet.');
  await tx.run('DELETE FROM workout WHERE id = ? AND owner_id = ?', [id, owner]);
  const lastSet = Math.max(0, ...p.entries.flatMap((e) => e.sets.map((s) => s.completedAt ?? 0))) || null;
  await tx.run(
    `INSERT INTO workout (id, owner_id, workout_date, state, started_at, finished_at, last_set_at, routine_id, routine_name, revision)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
    [id, owner, p.workoutDate, p.state, n(p.startedAt), n(p.finishedAt), lastSet, n(p.routineId), n(p.routineName)],
  );
  for (const e of p.entries) {
    // Planned rows always carry a target (routine items require reps or seconds).
    const planned = e.sets.some((s) => s.targetReps != null || s.targetSeconds != null) ? 1 : 0;
    await tx.run(
      'INSERT INTO entry (id, workout_id, exercise_id, position, unit, rest_mode, rest_s, planned) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [e.id, id, e.exerciseId, e.position, e.unit, e.restMode ?? 'default', n(e.restSeconds), planned],
    );
    for (const s of e.sets) {
      await tx.run(
        `INSERT INTO set_row (id, entry_id, position, phase, state, target_reps, target_seconds, target_load_tenths, target_unit,
           target_rir_min, target_rir_max, actual_load_tenths, actual_unit, actual_reps, actual_seconds, actual_rir, completed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          s.id, e.id, s.position, s.phase === 'warmup' ? 'warmup' : 'working', s.state, n(s.targetReps), n(s.targetSeconds), n(s.targetLoadTenths), n(s.targetUnit),
          n(s.targetRirMin), n(s.targetRirMax), n(s.actualLoadTenths), n(s.actualUnit), n(s.actualReps), n(s.actualSeconds),
          n(s.actualRir), n(s.completedAt),
        ],
      );
    }
  }
}

export async function applyRoutine(tx: SqlDriver, owner: string, id: string, p: RoutinePayload, uuid: Uuid, now: number) {
  const missing = await missingExercises(tx, p.items.map((i) => i.exerciseId));
  if (missing.length) throw new ApplyError('rejected', 'Uses an exercise this phone does not have yet.');
  const existing = await tx.get<{ created_at: number }>('SELECT created_at FROM routine WHERE id = ?', [id]);
  await tx.run('DELETE FROM routine WHERE id = ? AND owner_id = ?', [id, owner]);
  // Keep names unique per owner: a different local routine with the same name gets a suffix.
  let name = p.name;
  for (let k = 2; await tx.get('SELECT 1 FROM routine WHERE owner_id = ? AND name_key = ? AND id <> ?', [owner, normalizeName(name), id]); k++) {
    name = `${p.name.slice(0, 55)} (${k})`;
  }
  await tx.run('INSERT INTO routine (id, owner_id, name, name_key, created_at, updated_at, revision) VALUES (?, ?, ?, ?, ?, ?, 0)', [
    id, owner, name, normalizeName(name), existing?.created_at ?? now, now,
  ]);
  for (const i of p.items) {
    await tx.run(
      `INSERT INTO routine_item (id, routine_id, position, exercise_id, set_count, target_reps, target_seconds, target_load_tenths,
         target_unit, target_rir_min, target_rir_max, rest_mode, rest_s) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        uuid(), id, i.position, i.exerciseId, i.setCount, n(i.targetReps), n(i.targetSeconds), n(i.targetLoadTenths),
        n(i.targetUnit), n(i.targetRirMin), n(i.targetRirMax), i.restMode ?? 'default', n(i.restSeconds),
      ],
    );
  }
}

export async function applySettings(tx: SqlDriver, owner: string, p: SettingsPayload) {
  const t = p.bodyweightTarget ?? null;
  const r = p.reminders ?? { enabled: false, weekdays: [], time: '18:00' };
  await tx.run(
    `INSERT INTO settings (owner_id, unit, show_equivalent, text_scale, default_rest_s, body_figure, bw_target_tenths, bw_target_unit, bw_target_date,
       reminders_enabled, reminder_days, reminder_time, rest_alert, schedule) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (owner_id) DO UPDATE SET unit = excluded.unit, show_equivalent = excluded.show_equivalent,
       text_scale = excluded.text_scale, default_rest_s = excluded.default_rest_s, body_figure = excluded.body_figure,
       bw_target_tenths = excluded.bw_target_tenths, bw_target_unit = excluded.bw_target_unit, bw_target_date = excluded.bw_target_date,
       reminders_enabled = excluded.reminders_enabled, reminder_days = excluded.reminder_days, reminder_time = excluded.reminder_time,
       rest_alert = excluded.rest_alert, schedule = excluded.schedule`,
    [
      owner, p.unit, p.showEquivalent ? 1 : 0, p.textScale, p.defaultRestSeconds, p.bodyFigure === 'female' ? 'female' : 'male',
      t?.loadTenths ?? null, t?.unit ?? null, t?.date ?? null, r.enabled ? 1 : 0, JSON.stringify(parseDays(JSON.stringify(r.weekdays ?? []))),
      /^[0-2][0-9]:[0-5][0-9]$/.test(r.time) ? r.time : '18:00', p.restAlert ? 1 : 0,
      // Ids are kept even if the routine has not arrived yet; readers skip ids they cannot find.
      JSON.stringify(cleanSchedule(p.schedule)),
    ],
  );
}

/** P3: a custom exercise from another phone (FR-313). Catalog ids are never overwritten. */
export async function applyExercise(tx: SqlDriver, owner: string, id: string, p: ExercisePayload) {
  const existing = await tx.get<{ custom: number; owner_id: string | null }>('SELECT custom, owner_id FROM exercise WHERE id = ?', [id]);
  if (existing && (existing.custom !== 1 || existing.owner_id !== owner)) throw new ApplyError('rejected', 'Conflicts with a library exercise.');
  const key = normalizeName(p.name);
  const clash = await tx.get('SELECT 1 FROM exercise WHERE name_key = ? AND id <> ? AND (custom = 0 OR owner_id = ?)', [key, id, owner]);
  if (clash) throw new ApplyError('rejected', `An exercise named "${p.name}" already exists on this phone.`);
  await tx.run(
    `INSERT INTO exercise (id, source_id, name, logging_type, category, equipment, primary_muscles, secondary_muscles, instructions,
       owner_id, custom, archived, ever_used, name_key, revision)
     VALUES (?, ?, ?, ?, 'custom', 'other', ?, ?, '', ?, 1, ?, ?, ?, 0)
     ON CONFLICT (id) DO UPDATE SET name = excluded.name, logging_type = excluded.logging_type,
       primary_muscles = excluded.primary_muscles, secondary_muscles = excluded.secondary_muscles,
       archived = excluded.archived, ever_used = MAX(exercise.ever_used, excluded.ever_used), name_key = excluded.name_key`,
    [id, `custom:${id}`, p.name, p.loggingType, JSON.stringify(p.primaryMuscles ?? []), JSON.stringify(p.secondaryMuscles ?? []), owner, p.archived ? 1 : 0, p.everUsed ? 1 : 0, key],
  );
}

/** Applies one remote snapshot or tombstone. */
export async function applyRemote(
  tx: SqlDriver,
  owner: string,
  type: SyncAggregateType,
  id: string,
  payload: Record<string, unknown> | null,
  deleted: boolean,
  uuid: Uuid,
  now: number,
) {
  if (type === 'workout') {
    if (deleted || !payload) await tx.run('DELETE FROM workout WHERE id = ? AND owner_id = ?', [id, owner]);
    else await applyWorkout(tx, owner, id, payload as unknown as WorkoutPayload);
  } else if (type === 'routine') {
    if (deleted || !payload) await tx.run('DELETE FROM routine WHERE id = ? AND owner_id = ?', [id, owner]);
    else await applyRoutine(tx, owner, id, payload as unknown as RoutinePayload, uuid, now);
  } else if (type === 'settings' && payload && !deleted) {
    await applySettings(tx, owner, payload as unknown as SettingsPayload);
  } else if (type === 'exercise') {
    // Used exercises are archived, never deleted (FW-13); a tombstone only removes an unused one.
    if (deleted || !payload) await tx.run('DELETE FROM exercise WHERE id = ? AND owner_id = ? AND custom = 1 AND ever_used = 0', [id, owner]);
    else await applyExercise(tx, owner, id, payload as unknown as ExercisePayload);
  } else if (type === 'goal') {
    if (deleted || !payload) await tx.run('DELETE FROM goal WHERE id = ? AND owner_id = ?', [id, owner]);
    else await applyGoal(tx, owner, id, payload as unknown as Parameters<typeof applyGoal>[3], now);
  } else if (type === 'bodyweight') {
    if (deleted || !payload) await tx.run('DELETE FROM bodyweight WHERE id = ? AND owner_id = ?', [id, owner]);
    else await applyBodyweight(tx, owner, id, payload as unknown as { date: string; loadTenths: number; unit: Unit }, now);
  }
}

export const SCOPES_FOR: Record<SyncAggregateType, ('activeWorkout' | 'finishedWorkouts' | 'routines' | 'settings' | 'exercises' | 'goals' | 'bodyweight')[]> = {
  workout: ['activeWorkout', 'finishedWorkouts', 'exercises'],
  routine: ['routines'],
  settings: ['settings'],
  exercise: ['exercises', 'finishedWorkouts', 'routines', 'goals'],
  goal: ['goals'],
  bodyweight: ['bodyweight'],
};
