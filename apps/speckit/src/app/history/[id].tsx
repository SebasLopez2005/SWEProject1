// T209 — one finished workout as recorded (FR-302) with edit and confirmed delete (FR-306).
import { router, Stack, useLocalSearchParams, type Href } from 'expo-router';
import { Alert, Pressable, View } from 'react-native';
import { formatDayDate } from '../../domain/dates';
import { formatLoad } from '../../domain/format';
import { formatDuration, summarize } from '../../domain/summary';
import { roundOne } from '../../domain/units';
import { useScoped, useSession } from '../../state/session';
import { AppText, Button, Card, Screen } from '../../ui/kit';
import { SyncBadge } from '../../ui/SyncBadge';
import { colors, space } from '../../ui/theme';

export default function WorkoutDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { repo, settings } = useSession();
  const { data: w } = useScoped(['finishedWorkouts'], () => repo.getWorkout(id).catch(() => null), [id]);
  const unit = settings.unit ?? 'kg';
  if (w === null) return <Screen>{null}</Screen>;
  if (!w) {
    return (
      <Screen>
        <AppText color={colors.muted}>This workout was deleted.</AppText>
      </Screen>
    );
  }
  const s = summarize(w, unit);
  const remove = () =>
    Alert.alert(`Delete the workout on ${formatDayDate(w.workoutDate)}?`, `Its ${s.doneSets} recorded ${s.doneSets === 1 ? 'set' : 'sets'} will be removed from history and graphs. This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await repo.deleteFinishedWorkout(w.id);
          router.back();
        },
      },
    ]);

  return (
    <Screen>
      <Stack.Screen options={{ title: w.routineName ?? 'Workout', headerBackTitle: 'History' }} />
      <Card>
        <AppText variant="title">{formatDayDate(w.workoutDate)}</AppText>
        <AppText color={colors.muted}>Duration: {formatDuration(s.durationMs)}</AppText>
        <AppText color={colors.muted} tabular>
          {s.doneSets} working sets{s.warmupSets ? ` · ${s.warmupSets} warm-up` : ''} · {roundOne(s.weightedVolume)} {unit} volume
          {s.repsOnlyTotal ? ` · ${s.repsOnlyTotal} bodyweight reps` : ''}
          {s.secondsTotal ? ` · ${s.secondsTotal} s timed` : ''}
        </AppText>
        <SyncBadge type="workout" id={w.id} />
      </Card>
      {w.entries
        .filter((e) => e.sets.some((x) => x.state === 'done'))
        .map((e) => (
          <Card key={e.id}>
            <Pressable
              onPress={() => router.push(`/exercise/${e.exercise.id}` as Href)}
              accessibilityRole="link"
              accessibilityLabel={`${e.exercise.name}. Opens how to perform and this exercise's history`}
              style={{ minHeight: 32, justifyContent: 'center' }}
            >
              <AppText weight="600" color={colors.accent}>
                {e.exercise.name} ›
              </AppText>
            </Pressable>
            {e.sets
              .filter((x) => x.state === 'done')
              .map((x, i, all) => (
                <View key={x.id} style={{ flexDirection: 'row', gap: space.sm }}>
                  <AppText color={colors.faint} tabular style={{ width: 22 }} accessibilityLabel={x.phase === 'warmup' ? 'Warm-up' : `Set ${i + 1 - all.filter((y, j) => j < i && y.phase === 'warmup').length}`}>
                    {x.phase === 'warmup' ? 'W' : i + 1 - all.filter((y, j) => j < i && y.phase === 'warmup').length}
                  </AppText>
                  <AppText tabular style={{ flex: 1 }}>
                    {e.exercise.loggingType === 'weight_reps' && x.actualLoadTenths != null && x.actualUnit
                      ? `${formatLoad(x.actualLoadTenths, x.actualUnit, unit, settings.showEquivalent)} × ${x.actualReps}`
                      : e.exercise.loggingType === 'reps'
                        ? `${x.actualReps} reps`
                        : `${x.actualSeconds} s`}
                    {x.actualRir != null ? ` · RIR ${x.actualRir}` : ''}
                  </AppText>
                </View>
              ))}
          </Card>
        ))}
      <Button title="Edit workout" variant="secondary" onPress={() => router.push(`/history/edit/${w.id}` as Href)} />
      <Button title="Delete workout" variant="danger" onPress={remove} />
    </Screen>
  );
}
