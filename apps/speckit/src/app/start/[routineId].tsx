// Deep link for the home-screen widget: fitnesslog://start/today or fitnesslog://start/<routine id>.
// An unfinished workout always wins (one active workout per owner, FR-002), so the link resumes it.
// Otherwise it starts the routine and opens the workout; with nothing to start it opens Train.
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useSession } from '../../state/session';
import { colors } from '../../ui/theme';

export default function StartFromLink() {
  const { routineId } = useLocalSearchParams<{ routineId: string }>();
  const { repo } = useSession();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void (async () => {
      try {
        if (await repo.getActiveWorkout()) return router.replace('/workout');
        const routine = routineId === 'today' ? await repo.scheduledRoutine() : await repo.getRoutine(String(routineId));
        if (!routine) return router.replace('/train');
        await repo.startFromRoutine(routine.id);
        router.replace('/workout');
      } catch {
        router.replace('/train');
      }
    })();
  }, [repo, routineId]);

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.canvas }}>
      <ActivityIndicator color={colors.accent} accessibilityLabel="Opening your workout" />
    </View>
  );
}
