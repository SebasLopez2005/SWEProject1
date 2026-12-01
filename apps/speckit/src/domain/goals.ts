// T407 — lift goal evaluation (TR-09, research R37). Pure: compares unrounded kg.
import type { Unit } from './types';
import { toUnit } from './units';

export type GoalSet = { workoutId: string; date: string; loadTenths: number; unit: Unit; reps: number };
export type GoalStatus = { best: GoalSet | null; met: boolean; percent: number; deadlinePassed: boolean };

const kg = (tenths: number, unit: Unit) => toUnit(tenths, unit, 'kg');

/** Best qualifying set (reps ≥ minReps, heaviest in kg, earliest on ties) and progress. */
export function evaluateGoal(
  goal: { targetLoadTenths: number; targetUnit: Unit; minReps: number; deadline: string | null },
  sets: readonly GoalSet[],
  today: string,
): GoalStatus {
  const target = kg(goal.targetLoadTenths, goal.targetUnit);
  let best: GoalSet | null = null;
  for (const s of sets) {
    if (s.reps < goal.minReps) continue;
    if (!best) best = s;
    else {
      const d = kg(s.loadTenths, s.unit) - kg(best.loadTenths, best.unit);
      if (d > 1e-9 || (Math.abs(d) <= 1e-9 && s.date < best.date)) best = s;
    }
  }
  const bestKg = best ? kg(best.loadTenths, best.unit) : 0;
  const met = !!best && bestKg + 1e-9 >= target;
  return {
    best,
    met,
    percent: Math.min(100, Math.floor((bestKg / target) * 100)),
    deadlinePassed: !!goal.deadline && goal.deadline < today && !met,
  };
}
