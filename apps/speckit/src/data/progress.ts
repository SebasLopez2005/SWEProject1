// T301 — one read for every P4 view (specs/004-progress/data-model.md). Finished workouts with
// their done working sets and each exercise's muscles, grouped into PWorkout values.
import type { LoggingType, Unit } from '../domain/types';
import type { PWorkout } from '../domain/progress';
import type { SqlDriver, SqlValue } from './driver';

type Row = {
  id: string;
  workout_date: string;
  exercise_id: string;
  name: string;
  logging_type: LoggingType;
  primary_muscles: string;
  secondary_muscles: string;
  actual_load_tenths: number | null;
  actual_unit: Unit | null;
  actual_reps: number | null;
  actual_seconds: number | null;
  entry_id: string;
};

const parse = (json: string): string[] => {
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
};

export async function loadProgressWorkouts(db: SqlDriver, ownerId: string, from: string | null, to: string): Promise<PWorkout[]> {
  const params: SqlValue[] = [ownerId, from, from, to];
  const rows = await db.all<Row>(
    `SELECT w.id, w.workout_date, e.id AS entry_id, e.exercise_id, x.name, x.logging_type, x.primary_muscles, x.secondary_muscles,
            s.actual_load_tenths, s.actual_unit, s.actual_reps, s.actual_seconds
       FROM workout w
       JOIN entry e ON e.workout_id = w.id
       JOIN exercise x ON x.id = e.exercise_id
       JOIN set_row s ON s.entry_id = e.id AND s.state = 'done' AND s.phase = 'working'
      WHERE w.owner_id = ? AND w.state = 'finished' AND (? IS NULL OR w.workout_date >= ?) AND w.workout_date <= ?
      ORDER BY w.workout_date, w.id, e.position, s.position`,
    params,
  );
  const out: PWorkout[] = [];
  let w: PWorkout | null = null;
  let entryId: string | null = null;
  for (const r of rows) {
    if (!w || w.id !== r.id) {
      w = { id: r.id, date: r.workout_date, entries: [] };
      out.push(w);
      entryId = null;
    }
    if (entryId !== r.entry_id) {
      w.entries.push({
        exerciseId: r.exercise_id,
        exerciseName: r.name,
        loggingType: r.logging_type,
        primary: parse(r.primary_muscles),
        secondary: parse(r.secondary_muscles),
        sets: [],
      });
      entryId = r.entry_id;
    }
    w.entries[w.entries.length - 1].sets.push({ loadTenths: r.actual_load_tenths, unit: r.actual_unit, reps: r.actual_reps, seconds: r.actual_seconds });
  }
  return out;
}

/** The earliest finished workout date, for the "All time" period (FR-402). */
export async function earliestFinishedDate(db: SqlDriver, ownerId: string): Promise<string | null> {
  const r = await db.get<{ d: string | null }>("SELECT MIN(workout_date) AS d FROM workout WHERE owner_id = ? AND state = 'finished'", [ownerId]);
  return r?.d ?? null;
}
