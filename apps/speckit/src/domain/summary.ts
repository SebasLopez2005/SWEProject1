// T033 — finish summary (FR-010, FR-024): completed sets, weighted volume in the display unit,
// reps-only and timed work kept separate.
import { sumWeighted, type WeightedSet } from './units';
import type { LoggingType, SetState, Unit } from './types';

type SummarySet = {
  state: SetState;
  actualLoadTenths: number | null;
  actualUnit: Unit | null;
  actualReps: number | null;
  actualSeconds: number | null;
};

export type SummaryInput = {
  workoutDate: string;
  startedAt: number | null;
  finishedAt: number | null;
  entries: readonly { exercise: { name: string; loggingType: LoggingType }; sets: readonly SummarySet[] }[];
};

export type WorkoutSummary = {
  workoutDate: string;
  durationMs: number | null;
  exercises: { name: string; doneSets: number; totalRows: number }[];
  doneSets: number;
  /** P5 FR-512: completed warm-up rows, counted apart from working sets. */
  warmupSets: number;
  totalRows: number;
  weightedVolume: number;
  repsOnlyTotal: number;
  secondsTotal: number;
};

export function summarize(w: SummaryInput, display: Unit): WorkoutSummary {
  const weighted: WeightedSet[] = [];
  let repsOnlyTotal = 0;
  let secondsTotal = 0;
  let warmups = 0;
  const exercises = w.entries.map((e) => {
    const done = e.sets.filter((s) => s.state === 'done' && (s as { phase?: string }).phase !== 'warmup');
    warmups += e.sets.filter((s) => s.state === 'done' && (s as { phase?: string }).phase === 'warmup').length;
    for (const s of done) {
      if (e.exercise.loggingType === 'weight_reps' && s.actualLoadTenths != null && s.actualUnit && s.actualReps) {
        weighted.push({ loadTenths: s.actualLoadTenths, unit: s.actualUnit, reps: s.actualReps });
      } else if (e.exercise.loggingType === 'reps') repsOnlyTotal += s.actualReps ?? 0;
      else if (e.exercise.loggingType === 'seconds') secondsTotal += s.actualSeconds ?? 0;
    }
    return { name: e.exercise.name, doneSets: done.length, totalRows: e.sets.filter((s) => (s as { phase?: string }).phase !== 'warmup').length };
  });
  return {
    workoutDate: w.workoutDate,
    durationMs: w.startedAt != null && w.finishedAt != null ? w.finishedAt - w.startedAt : null,
    exercises,
    doneSets: exercises.reduce((a, e) => a + e.doneSets, 0),
    warmupSets: warmups,
    totalRows: exercises.reduce((a, e) => a + e.totalRows, 0),
    weightedVolume: sumWeighted(weighted, display),
    repsOnlyTotal,
    secondsTotal,
  };
}

export function formatDuration(ms: number | null): string {
  if (ms == null) return 'Not recorded';
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return 'Under 1 min';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h} h ${m} min` : `${m} min`;
}
