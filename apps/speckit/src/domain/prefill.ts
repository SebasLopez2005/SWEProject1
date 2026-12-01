// T032 — ad hoc prefill (FR-006). Suggestions only: nothing is recorded until confirmed.
import { convertTenths } from './units';
import type { LoggingType, SetState, Unit } from './types';

export type DoneLike = {
  state: SetState;
  actualLoadTenths: number | null;
  actualUnit: Unit | null;
  actualReps: number | null;
  actualSeconds: number | null;
  actualRir: number | null;
};

export type Prefill = {
  loadTenths: number | null;
  unit: Unit;
  reps: number | null;
  seconds: number | null;
  rir: number | null;
};

function fromSet(s: DoneLike, type: LoggingType, entryUnit: Unit): Prefill {
  let loadTenths: number | null = null;
  if (type === 'weight_reps' && s.actualLoadTenths != null) {
    const from = s.actualUnit ?? entryUnit;
    loadTenths = from === entryUnit ? s.actualLoadTenths : convertTenths(s.actualLoadTenths, from, entryUnit);
  }
  return {
    loadTenths,
    unit: entryUnit,
    reps: type === 'seconds' ? null : s.actualReps,
    seconds: type === 'seconds' ? s.actualSeconds : null,
    rir: null,
  };
}

/** Previous done set in the entry, else the latest completed working set of the exercise. */
export function prefillAdHoc(args: {
  loggingType: LoggingType;
  entryUnit: Unit;
  entrySets: readonly DoneLike[];
  latestPrevious: DoneLike | null;
}): Prefill {
  const lastInEntry = [...args.entrySets].reverse().find((s) => s.state === 'done' && (s as { phase?: string }).phase !== 'warmup');
  const source = lastInEntry ?? args.latestPrevious;
  if (!source) return { loadTenths: null, unit: args.entryUnit, reps: null, seconds: null, rir: null };
  return fromSet(source, args.loggingType, args.entryUnit);
}

export type PlannedTarget = {
  targetReps: number | null;
  targetSeconds: number | null;
  targetLoadTenths: number | null;
  targetUnit: Unit | null;
};

/**
 * Planned row (FR-006, clarification 1): the routine's target first; a target without a load
 * takes the load from the latest completed working set of the exercise.
 */
export function prefillPlanned(args: {
  loggingType: LoggingType;
  entryUnit: Unit;
  target: PlannedTarget;
  latestPrevious: DoneLike | null;
}): Prefill {
  const { loggingType: type, entryUnit, target, latestPrevious } = args;
  let loadTenths: number | null = null;
  if (type === 'weight_reps') {
    if (target.targetLoadTenths != null) {
      const from = target.targetUnit ?? entryUnit;
      loadTenths = from === entryUnit ? target.targetLoadTenths : convertTenths(target.targetLoadTenths, from, entryUnit);
    } else if (latestPrevious) {
      loadTenths = fromSet(latestPrevious, type, entryUnit).loadTenths;
    }
  }
  return {
    loadTenths,
    unit: entryUnit,
    reps: type === 'seconds' ? null : target.targetReps,
    seconds: type === 'seconds' ? target.targetSeconds : null,
    rir: null,
  };
}
