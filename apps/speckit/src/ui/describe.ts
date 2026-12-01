// Short text descriptions shared by screens (routine items, set targets).
import { formatTenths } from '../domain/units';
import type { RoutineView, SetView } from '../data/repository';
import type { LoggingType } from '../domain/types';

export function describeItem(i: RoutineView['items'][number]): string {
  const target =
    i.exercise.loggingType === 'seconds'
      ? `${i.setCount} × ${i.targetSeconds} s`
      : `${i.setCount} × ${i.targetReps}${i.targetLoadTenths != null ? ` @ ${formatTenths(i.targetLoadTenths)} ${i.targetUnit}` : ''}`;
  return `${i.exercise.name} ${target}`;
}

/** "Target 60 kg × 12 · RIR 1–3" for a planned row (TR-02), or null for an ad hoc row. */
export function describeTarget(s: SetView, type: LoggingType): string | null {
  if (s.targetReps == null && s.targetSeconds == null) return null;
  const parts: string[] = [];
  if (type === 'seconds') parts.push(`${s.targetSeconds} s`);
  else parts.push(`${s.targetLoadTenths != null ? `${formatTenths(s.targetLoadTenths)} ${s.targetUnit} × ` : ''}${s.targetReps}${s.targetLoadTenths == null ? ' reps' : ''}`);
  if (s.targetRirMin != null || s.targetRirMax != null) {
    parts.push(s.targetRirMin === s.targetRirMax || s.targetRirMax == null ? `RIR ${s.targetRirMin}` : `RIR ${s.targetRirMin ?? 0}–${s.targetRirMax}`);
  }
  return `Target ${parts.join(' · ')}`;
}
