// Mirrors the active workout into an iOS Live Activity. It listens to the change bus, not to a
// screen, so every way a workout starts (routine, empty workout, fitnesslog://start deep link)
// or ends (finish, discard) is covered, also while the workout screen is not mounted.
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { loadActivityApi } from '../liveActivity/native';
import { createActivitySync } from '../liveActivity/sync';
import { useSession } from './session';

export function LiveActivityController() {
  const { repo, bus } = useSession();

  useEffect(() => {
    const api = loadActivityApi();
    if (!api) return;
    const activity = createActivitySync(api);
    let alive = true;
    const refresh = async () => {
      try {
        const [workout, rest] = await Promise.all([repo.getActiveWorkout(), repo.getRestState()]);
        if (alive) await activity.sync(workout, rest);
      } catch {
        // A Live Activity is a convenience; never let it disturb logging.
      }
    };
    void refresh();
    const unsubscribe = bus.subscribe(['activeWorkout', 'rest'], () => void refresh());
    const appState = AppState.addEventListener('change', (s) => {
      if (s === 'active') void refresh();
    });
    return () => {
      alive = false;
      unsubscribe();
      appState.remove();
    };
  }, [repo, bus]);

  return null;
}
