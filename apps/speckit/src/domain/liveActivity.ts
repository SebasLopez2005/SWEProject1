// Live Activity content for the active workout (Lock Screen + Dynamic Island). Pure mapping from
// the workout and rest state to the small JSON payload the iOS widget extension renders; the
// layout itself lives in src/liveActivity/WorkoutActivity.tsx.
import type { EntryView, SetView, WorkoutView } from '../data/workouts';
import type { RestState } from './rest';
import { formatTenths } from './units';

/** Everything the Live Activity shows. Plain JSON: times are epoch milliseconds. */
export type WorkoutActivityProps = {
  /** Routine name, or "Workout" for an empty workout. */
  title: string;
  /** When the workout started; null for a backdated workout (no elapsed timer). */
  startedAt: number | null;
  /** The exercise being worked on, or null before the first exercise is added. */
  exercise: string | null;
  /** "Set 2 of 4", "Warm-up", "All 4 sets done". */
  setLabel: string | null;
  /** "4×5 @ 100 lb", "3×30 s", or null for an ad hoc exercise without targets. */
  target: string | null;
  /** Running rest countdown deadline. */
  restEndsAt: number | null;
  /** Remaining rest while the countdown is paused. */
  restPausedMs: number | null;
  /** Working sets recorded so far. */
  setsDone: number;
};

const isWorking = (s: SetView) => s.phase !== 'warmup';
const isOpen = (s: SetView) => s.state === 'pending';

/**
 * The exercise the lifter is on: the entry of the most recently recorded set while it still has
 * sets to do, else the first entry with sets to do, else the entry recorded last (or the last one).
 */
export function currentEntry(entries: readonly EntryView[]): EntryView | null {
  if (entries.length === 0) return null;
  let last: { entry: EntryView; at: number } | null = null;
  for (const e of entries) {
    for (const s of e.sets) {
      if (s.state === 'done' && s.completedAt != null && (!last || s.completedAt >= last.at)) last = { entry: e, at: s.completedAt };
    }
  }
  if (last && last.entry.sets.some(isOpen)) return last.entry;
  const open = entries.find((e) => e.sets.some(isOpen));
  if (open) return open;
  return last?.entry ?? entries[entries.length - 1];
}

/** "Set 2 of 4": the next open working set; "Warm-up" while warm-ups remain first. */
export function setLabel(entry: EntryView): string | null {
  const working = entry.sets.filter(isWorking);
  const next = entry.sets.find(isOpen);
  if (next && !isWorking(next)) return 'Warm-up';
  if (working.length === 0) return entry.sets.length === 0 ? null : 'Warm-up';
  const index = next ? working.indexOf(next) : -1;
  if (index === -1) {
    const done = working.filter((s) => s.state === 'done').length;
    return `All ${done} ${done === 1 ? 'set' : 'sets'} done`;
  }
  return `Set ${index + 1} of ${working.length}`;
}

/** "4×5 @ 100 lb" from the planned targets of the working sets (the next open one first). */
export function targetLabel(entry: EntryView): string | null {
  const working = entry.sets.filter(isWorking);
  const ref = working.find(isOpen) ?? working[working.length - 1];
  if (!ref) return null;
  const n = working.length;
  if (entry.exercise.loggingType === 'seconds' || (ref.targetReps == null && ref.targetSeconds != null)) {
    return ref.targetSeconds != null ? `${n}×${ref.targetSeconds} s` : null;
  }
  if (ref.targetReps == null) return null;
  const load = ref.targetLoadTenths != null && ref.targetLoadTenths > 0 ? ` @ ${formatTenths(ref.targetLoadTenths)} ${ref.targetUnit ?? entry.unit}` : '';
  return `${n}×${ref.targetReps}${load}`;
}

export function activityProps(workout: WorkoutView, rest: RestState | null): WorkoutActivityProps {
  const entry = currentEntry(workout.entries);
  const setsDone = workout.entries.reduce((n, e) => n + e.sets.filter((s) => isWorking(s) && s.state === 'done').length, 0);
  return {
    title: workout.routineName?.trim() || 'Workout',
    startedAt: workout.startedAt,
    exercise: entry?.exercise.name ?? null,
    setLabel: entry ? setLabel(entry) : null,
    target: entry ? targetLabel(entry) : null,
    restEndsAt: rest?.deadlineAt ?? null,
    restPausedMs: rest && rest.deadlineAt == null ? Math.max(0, rest.remainingMs ?? 0) : null,
    setsDone,
  };
}

/** True when two payloads render the same, so the controller can skip a redundant update. */
export function sameProps(a: WorkoutActivityProps | null, b: WorkoutActivityProps | null): boolean {
  if (!a || !b) return a === b;
  return (Object.keys(a) as (keyof WorkoutActivityProps)[]).every((k) => a[k] === b[k]);
}
