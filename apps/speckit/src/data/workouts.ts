// Read models and SQL helpers for workouts (data-model.md workout, entry, set_row).
// Used by the repository inside and outside transactions.
import type { Exercise, LoggingType, RestMode, SetState, Unit } from '../domain/types';
import type { SqlDriver } from './driver';

export type SetView = {
  id: string;
  position: number;
  /** P5 TR-04: warm-up rows never count as working sets. */
  phase: 'warmup' | 'working';
  state: SetState;
  targetReps: number | null;
  targetSeconds: number | null;
  targetLoadTenths: number | null;
  targetUnit: Unit | null;
  targetRirMin: number | null;
  targetRirMax: number | null;
  actualLoadTenths: number | null;
  actualUnit: Unit | null;
  actualReps: number | null;
  actualSeconds: number | null;
  actualRir: number | null;
  completedAt: number | null;
};

export type EntryView = {
  id: string;
  position: number;
  unit: Unit;
  restMode: RestMode;
  restSeconds: number | null;
  planned: boolean;
  exercise: Exercise;
  sets: SetView[];
};

export type WorkoutView = {
  id: string;
  workoutDate: string;
  state: 'active' | 'finished';
  startedAt: number | null;
  finishedAt: number | null;
  lastSetAt: number | null;
  routineId: string | null;
  routineName: string | null;
  revision: number;
  entries: EntryView[];
};

export type ExerciseRow = {
  id: string;
  source_id: string;
  name: string;
  logging_type: LoggingType;
  category: string;
  equipment: string;
  primary_muscles: string;
  secondary_muscles: string;
  instructions: string;
  custom?: number;
  archived?: number;
  ever_used?: number;
};

export function mapExercise(r: ExerciseRow): Exercise {
  return {
    id: r.id,
    sourceId: r.source_id,
    name: r.name,
    loggingType: r.logging_type,
    category: r.category,
    equipment: r.equipment,
    primaryMuscles: JSON.parse(r.primary_muscles) as string[],
    secondaryMuscles: JSON.parse(r.secondary_muscles) as string[],
    instructions: r.instructions,
    custom: r.custom === 1,
    archived: r.archived === 1,
    everUsed: r.ever_used === 1,
  };
}

type SetRow = {
  id: string;
  entry_id: string;
  position: number;
  phase: 'warmup' | 'working';
  state: SetState;
  target_reps: number | null;
  target_seconds: number | null;
  target_load_tenths: number | null;
  target_unit: Unit | null;
  target_rir_min: number | null;
  target_rir_max: number | null;
  actual_load_tenths: number | null;
  actual_unit: Unit | null;
  actual_reps: number | null;
  actual_seconds: number | null;
  actual_rir: number | null;
  completed_at: number | null;
};

export function mapSet(r: SetRow): SetView {
  return {
    id: r.id,
    position: r.position,
    phase: r.phase ?? 'working',
    state: r.state,
    targetReps: r.target_reps,
    targetSeconds: r.target_seconds,
    targetLoadTenths: r.target_load_tenths,
    targetUnit: r.target_unit,
    targetRirMin: r.target_rir_min,
    targetRirMax: r.target_rir_max,
    actualLoadTenths: r.actual_load_tenths,
    actualUnit: r.actual_unit,
    actualReps: r.actual_reps,
    actualSeconds: r.actual_seconds,
    actualRir: r.actual_rir,
    completedAt: r.completed_at,
  };
}

type WorkoutRow = {
  id: string;
  workout_date: string;
  state: 'active' | 'finished';
  started_at: number | null;
  finished_at: number | null;
  last_set_at: number | null;
  routine_id: string | null;
  routine_name: string | null;
  revision: number;
};

type EntryRow = { id: string; position: number; unit: Unit; rest_mode: RestMode; rest_s: number | null; planned: number } & ExerciseRow & {
  entry_id: string;
};

/** Loads one workout with entries (in order), their exercises and sets (in order). */
export async function loadWorkout(db: SqlDriver, id: string): Promise<WorkoutView | null> {
  const w = await db.get<WorkoutRow>('SELECT * FROM workout WHERE id = ?', [id]);
  if (!w) return null;
  const entries = await db.all<EntryRow>(
    `SELECT e.id AS entry_id, e.position, e.unit, e.rest_mode, e.rest_s, e.planned, x.*
       FROM entry e JOIN exercise x ON x.id = e.exercise_id
      WHERE e.workout_id = ? ORDER BY e.position`,
    [id],
  );
  const sets = await db.all<SetRow>(
    `SELECT s.* FROM set_row s JOIN entry e ON e.id = s.entry_id
      WHERE e.workout_id = ? ORDER BY s.position`,
    [id],
  );
  return {
    id: w.id,
    workoutDate: w.workout_date,
    state: w.state,
    startedAt: w.started_at,
    finishedAt: w.finished_at,
    lastSetAt: w.last_set_at,
    routineId: w.routine_id,
    routineName: w.routine_name,
    revision: w.revision,
    entries: entries.map((e) => ({
      id: e.entry_id,
      position: e.position,
      unit: e.unit,
      restMode: e.rest_mode,
      restSeconds: e.rest_s,
      planned: e.planned === 1,
      exercise: mapExercise(e),
      sets: sets.filter((s) => s.entry_id === e.entry_id).map(mapSet),
    })),
  };
}

/** Outbox payload for a workout (contracts/outbox-operation.schema.json `workout`). */
export function workoutPayload(w: WorkoutView) {
  return {
    workoutDate: w.workoutDate,
    state: w.state,
    startedAt: w.startedAt,
    finishedAt: w.finishedAt,
    routineId: w.routineId,
    routineName: w.routineName,
    entries: w.entries.map((e) => ({
      id: e.id,
      exerciseId: e.exercise.id,
      position: e.position,
      unit: e.unit,
      restMode: e.restMode,
      restSeconds: e.restSeconds,
      sets: e.sets.map((s) => ({
        id: s.id,
        position: s.position,
        phase: s.phase,
        state: s.state,
        targetReps: s.targetReps,
        targetSeconds: s.targetSeconds,
        targetLoadTenths: s.targetLoadTenths,
        targetUnit: s.targetUnit,
        targetRirMin: s.targetRirMin,
        targetRirMax: s.targetRirMax,
        actualLoadTenths: s.actualLoadTenths,
        actualUnit: s.actualUnit,
        actualReps: s.actualReps,
        actualSeconds: s.actualSeconds,
        actualRir: s.actualRir,
        completedAt: s.completedAt,
      })),
    })),
  };
}

export const SET_COLUMNS = [
  'id',
  'entry_id',
  'position',
  'phase',
  'state',
  'target_reps',
  'target_seconds',
  'target_load_tenths',
  'target_unit',
  'target_rir_min',
  'target_rir_max',
  'actual_load_tenths',
  'actual_unit',
  'actual_reps',
  'actual_seconds',
  'actual_rir',
  'completed_at',
] as const;

export const ENTRY_COLUMNS = ['id', 'workout_id', 'exercise_id', 'position', 'unit', 'rest_mode', 'rest_s', 'planned'] as const;
