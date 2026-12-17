// Keeps one Live Activity in step with the active workout. Platform-free: the native start /
// update / end calls are injected, so the logic is unit-tested in Node (tests/domain).
import { activityProps, sameProps, type WorkoutActivityProps } from '../domain/liveActivity';
import type { RestState } from '../domain/rest';
import type { WorkoutView } from '../data/workouts';

export type ActivityHandle = {
  update(props: WorkoutActivityProps, staleDate?: Date): Promise<void>;
  end(props?: WorkoutActivityProps): Promise<void>;
};

export type ActivityApi = {
  /** Activities still running from an earlier launch. */
  existing(): ActivityHandle[];
  start(props: WorkoutActivityProps, url: string, staleDate?: Date): ActivityHandle;
};

export const WORKOUT_URL = 'fitnesslog://workout';

/** The rest deadline, so the activity flips to "Rest done" on time even while the app sleeps. */
const staleFor = (p: WorkoutActivityProps) => (p.restEndsAt != null ? new Date(p.restEndsAt) : undefined);

export function createActivitySync(api: ActivityApi) {
  let handle: ActivityHandle | null = null;
  let shown: WorkoutActivityProps | null = null;
  let adopted = false;
  let queue: Promise<void> = Promise.resolve();

  async function apply(workout: WorkoutView | null, rest: RestState | null) {
    if (!adopted) {
      adopted = true;
      const [first, ...extra] = api.existing();
      handle = first ?? null;
      // More than one activity can only be left over from a crash; keep one.
      for (const h of extra) await h.end().catch(() => undefined);
    }
    if (!workout) {
      if (handle) {
        const h = handle;
        handle = null;
        shown = null;
        await h.end().catch(() => undefined);
      }
      return;
    }
    const next = activityProps(workout, rest);
    if (handle && sameProps(shown, next)) return;
    shown = null;
    if (handle) {
      try {
        await handle.update(next, staleFor(next));
      } catch {
        handle = null; // the activity is gone (ended by the system); start a fresh one next time
        return;
      }
    } else handle = api.start(next, WORKOUT_URL, staleFor(next));
    shown = next;
  }

  return {
    /** Serialized so a burst of changes never starts two activities. Errors are swallowed. */
    sync(workout: WorkoutView | null, rest: RestState | null): Promise<void> {
      queue = queue.then(() => apply(workout, rest)).catch(() => undefined);
      return queue;
    },
  };
}
