// Read models for routines (data-model.md routine, routine_item).
import type { Exercise, RestMode, Unit } from '../domain/types';
import type { SqlDriver } from './driver';
import { mapExercise, type ExerciseRow } from './workouts';

export type RoutineItemInput = {
  exerciseId: string;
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

export type RoutineItemView = {
  id: string;
  position: number;
  exercise: Exercise;
  setCount: number;
  targetReps: number | null;
  targetSeconds: number | null;
  targetLoadTenths: number | null;
  targetUnit: Unit | null;
  targetRirMin: number | null;
  targetRirMax: number | null;
  restMode: RestMode;
  restSeconds: number | null;
};

export type RoutineView = { id: string; name: string; revision: number; updatedAt: number; items: RoutineItemView[] };

type ItemRow = ExerciseRow & {
  item_id: string;
  position: number;
  set_count: number;
  target_reps: number | null;
  target_seconds: number | null;
  target_load_tenths: number | null;
  target_unit: Unit | null;
  target_rir_min: number | null;
  target_rir_max: number | null;
  rest_mode: RestMode;
  rest_s: number | null;
  routine_id: string;
};

export async function loadRoutines(db: SqlDriver, ownerId: string, routineId?: string): Promise<RoutineView[]> {
  const routines = await db.all<{ id: string; name: string; revision: number; updated_at: number }>(
    `SELECT id, name, revision, updated_at FROM routine WHERE owner_id = ? ${routineId ? 'AND id = ?' : ''} ORDER BY name COLLATE NOCASE`,
    routineId ? [ownerId, routineId] : [ownerId],
  );
  if (!routines.length) return [];
  const items = await db.all<ItemRow>(
    `SELECT i.id AS item_id, i.routine_id, i.position, i.set_count, i.target_reps, i.target_seconds, i.target_load_tenths,
            i.target_unit, i.target_rir_min, i.target_rir_max, i.rest_mode, i.rest_s, x.*
       FROM routine_item i JOIN exercise x ON x.id = i.exercise_id
      WHERE i.routine_id IN (${routines.map(() => '?').join(', ')}) ORDER BY i.position`,
    routines.map((r) => r.id),
  );
  return routines.map((r) => ({
    id: r.id,
    name: r.name,
    revision: r.revision,
    updatedAt: r.updated_at,
    items: items
      .filter((i) => i.routine_id === r.id)
      .map((i) => ({
        id: i.item_id,
        position: i.position,
        exercise: mapExercise(i),
        setCount: i.set_count,
        targetReps: i.target_reps,
        targetSeconds: i.target_seconds,
        targetLoadTenths: i.target_load_tenths,
        targetUnit: i.target_unit,
        targetRirMin: i.target_rir_min,
        targetRirMax: i.target_rir_max,
        restMode: i.rest_mode,
        restSeconds: i.rest_s,
      })),
  }));
}

/** Outbox payload for a routine (contracts/outbox-operation.schema.json `routine`). */
export function routinePayload(r: RoutineView) {
  return {
    name: r.name,
    items: r.items.map((i) => ({
      exerciseId: i.exercise.id,
      position: i.position,
      setCount: i.setCount,
      targetReps: i.targetReps,
      targetSeconds: i.targetSeconds,
      targetLoadTenths: i.targetLoadTenths,
      targetUnit: i.targetUnit,
      targetRirMin: i.targetRirMin,
      targetRirMax: i.targetRirMax,
      restMode: i.restMode,
      restSeconds: i.restSeconds,
    })),
  };
}
