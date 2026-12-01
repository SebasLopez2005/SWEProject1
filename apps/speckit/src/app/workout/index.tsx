// T040 — active workout (FR-008, FR-009, FR-012, FR-015, FR-016, FR-033). Reads only the
// `activeWorkout` scope, so recording a set never reloads other screens.
import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, View } from 'react-native';
import { formatShortDate } from '../../domain/dates';
import { RepositoryError } from '../../data/repository';
import { reportRecordRendered } from '../../state/perf';
import { useScoped, useSession } from '../../state/session';
import { EntryCard } from '../../ui/EntryCard';
import { RestBar } from '../../ui/RestBar';
import { AppText, Banner, Button, confirm, Screen } from '../../ui/kit';
import { colors, space } from '../../ui/theme';

export default function ActiveWorkout() {
  const { repo } = useSession();
  const { data, reload } = useScoped(['activeWorkout'], async () => ({
    workout: await repo.getActiveWorkout(),
    canUndo: await repo.canUndo(),
  }));
  const [error, setError] = useState<string | null>(null);
  // SC-003 timing (development builds only): runs after the render that shows new data.
  useEffect(() => {
    if (data) reportRecordRendered();
  }, [data]);

  // Leaving the workout screen ends the undo window (FR-008).
  useFocusEffect(
    useCallback(
      () => () => {
        void repo.clearUndo();
      },
      [repo],
    ),
  );

  const workout = data?.workout;
  if (data && !workout) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Workout' }} />
        <AppText color={colors.muted}>There is no workout in progress.</AppText>
        <Button title="Back to Train" variant="secondary" onPress={() => router.back()} />
      </Screen>
    );
  }
  if (!workout) return <Screen>{null}</Screen>;

  const doneSets = workout.entries.reduce((n, e) => n + e.sets.filter((s) => s.state === 'done').length, 0);

  const finish = async (confirmSkips = false) => {
    try {
      setError(null);
      const { workout: w, droppedEntries } = await repo.finishWorkout(workout.id, { confirmSkips });
      router.replace({ pathname: '/workout/summary/[id]', params: { id: w.id, dropped: droppedEntries.join('|') } });
    } catch (e) {
      if (e instanceof RepositoryError && e.code === 'NOTHING_RECORDED') {
        Alert.alert('Nothing recorded yet', 'Record at least one set to finish, or discard this workout.', [
          { text: 'Keep logging', style: 'cancel' },
          { text: 'Discard workout', style: 'destructive', onPress: discard },
        ]);
      } else if (e instanceof RepositoryError && e.code === 'NEEDS_CONFIRMATION') {
        confirm('Finish workout?', e.message, 'Finish', () => finish(true), false);
      } else setError(e instanceof Error ? e.message : 'Not saved. Try again.');
    }
  };

  const discard = () =>
    confirm('Discard this workout?', `${doneSets} recorded ${doneSets === 1 ? 'set' : 'sets'} will be deleted. This cannot be undone.`, 'Discard', async () => {
      await repo.discardWorkout(workout.id);
      router.back();
    });

  const undo = async () => {
    try {
      await repo.undoDelete();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Nothing to undo.');
    }
  };

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: workout.routineName ?? 'Workout',
          headerRight: () => <Button title="Finish" compact onPress={() => finish(false)} accessibilityLabel="Finish workout" />,
        }}
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.sm, justifyContent: 'space-between', alignItems: 'center' }}>
        <AppText variant="secondary" color={colors.muted}>
          {formatShortDate(workout.workoutDate)} · {doneSets} {doneSets === 1 ? 'set' : 'sets'}
        </AppText>
        <AppText variant="caption" color={colors.success} accessibilityLabel="Saved on this device">
          ● Saved on this device
        </AppText>
      </View>
      {error ? <Banner tone="danger">{error}</Banner> : null}
      <RestBar />
      {data?.canUndo ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surfaceRaised, borderRadius: 12, paddingLeft: space.md }}>
          <AppText variant="secondary">Deleted.</AppText>
          <Button title="Undo" variant="ghost" compact onPress={undo} accessibilityLabel="Undo delete" />
        </View>
      ) : null}
      {workout.entries.length === 0 ? (
        <AppText color={colors.muted}>Add your first exercise. Sets are saved on this phone as soon as you check them off.</AppText>
      ) : null}
      {workout.entries.map((e) => (
        <EntryCard key={e.id} workoutId={workout.id} entry={e} onChanged={() => void reload()} />
      ))}
      <Button title="Add exercise" variant="secondary" onPress={() => router.push({ pathname: '/exercise-picker', params: { workoutId: workout.id } })} />
      <Button title="Discard workout" variant="danger" onPress={discard} style={{ marginTop: space.lg }} />
    </Screen>
  );
}
