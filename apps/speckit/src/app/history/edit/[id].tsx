// T214 — correct a finished workout with the same rows as recording (FR-304, FR-305, R25).
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Alert, View } from 'react-native';
import { addDays, formatDayDate, todayLocal } from '../../../domain/dates';
import { useScoped, useSession } from '../../../state/session';
import { EntryCard } from '../../../ui/EntryCard';
import { AppText, Button, Card, Screen } from '../../../ui/kit';
import { colors, space } from '../../../ui/theme';

export default function EditWorkout() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { repo } = useSession();
  const { data: w, reload } = useScoped(['finishedWorkouts'], () => repo.getWorkout(id).catch(() => null), [id]);
  if (!w) return <Screen>{null}</Screen>;
  const today = todayLocal();
  const move = async (days: number) => {
    try {
      await repo.changeWorkoutDate(w.id, addDays(w.workoutDate, days));
    } catch (e) {
      Alert.alert('Not saved', e instanceof Error ? e.message : 'Try again.');
    }
  };
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Edit workout', headerBackTitle: 'Workout' }} />
      <Card>
        <AppText variant="secondary" color={colors.muted}>
          Date
        </AppText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Button title="‹" variant="secondary" compact onPress={() => void move(-1)} accessibilityLabel="Previous day" />
          <AppText variant="headline" style={{ flex: 1, textAlign: 'center' }}>
            {formatDayDate(w.workoutDate)}
          </AppText>
          <Button title="›" variant="secondary" compact disabled={w.workoutDate >= today} onPress={() => void move(1)} accessibilityLabel="Next day" accessibilityHint="Future dates cannot be chosen" />
        </View>
        <AppText variant="caption" color={colors.faint}>
          Changes save as you make them and update history and “Last time” immediately.
        </AppText>
      </Card>
      {w.entries.map((e) => (
        <EntryCard key={e.id} workoutId={w.id} entry={e} onChanged={() => void reload()} finished />
      ))}
      <Button title="Add exercise" variant="secondary" onPress={() => router.push({ pathname: '/exercise-picker', params: { workoutId: w.id } })} />
      <Button title="Done" onPress={() => router.back()} style={{ marginTop: space.md }} />
    </Screen>
  );
}
