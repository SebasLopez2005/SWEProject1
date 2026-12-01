// T042 — finish summary (FR-010, FR-024): date, duration, exercises, completed sets, weighted
// volume in the preferred unit, reps-only and timed work separately, dropped entries.
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { formatShortDate } from '../../../domain/dates';
import { formatDuration, summarize } from '../../../domain/summary';
import { roundOne } from '../../../domain/units';
import { useScoped, useSession } from '../../../state/session';
import { AppText, Banner, Button, Card, Group, ListRow, Screen } from '../../../ui/kit';
import { colors, space } from '../../../ui/theme';

export default function Summary() {
  const { id, dropped } = useLocalSearchParams<{ id: string; dropped?: string }>();
  const { repo, settings } = useSession();
  const { data: workout } = useScoped(['finishedWorkouts'], () => repo.getWorkout(id), [id]);
  if (!workout) return <Screen>{null}</Screen>;
  const unit = settings.unit ?? 'kg';
  const s = summarize(workout, unit);
  const droppedNames = dropped ? dropped.split('|').filter(Boolean) : [];
  const planned = workout.entries.some((e) => e.planned);

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Workout saved', headerBackVisible: false, gestureEnabled: false }} />
      <Card>
        <AppText variant="title">{formatShortDate(s.workoutDate)}</AppText>
        <AppText color={colors.muted}>Duration: {formatDuration(s.durationMs)}</AppText>
        <View style={{ flexDirection: 'row', gap: space.lg, flexWrap: 'wrap' }}>
          <View>
            <AppText variant="caption" color={colors.muted}>
              SETS
            </AppText>
            <AppText variant="headline" tabular>
              {planned ? `${s.doneSets} of ${s.totalRows} planned` : s.doneSets}
            </AppText>
          </View>
          <View>
            <AppText variant="caption" color={colors.muted}>
              VOLUME
            </AppText>
            <AppText variant="headline" tabular>
              {roundOne(s.weightedVolume)} {unit}
            </AppText>
          </View>
          {s.repsOnlyTotal ? (
            <View>
              <AppText variant="caption" color={colors.muted}>
                BODYWEIGHT REPS
              </AppText>
              <AppText variant="headline" tabular>
                {s.repsOnlyTotal}
              </AppText>
            </View>
          ) : null}
          {s.secondsTotal ? (
            <View>
              <AppText variant="caption" color={colors.muted}>
                TIMED
              </AppText>
              <AppText variant="headline" tabular>
                {s.secondsTotal} s
              </AppText>
            </View>
          ) : null}
        </View>
      </Card>
      {droppedNames.length ? (
        <Banner>
          {droppedNames.join(', ')} had no recorded sets and {droppedNames.length === 1 ? 'was' : 'were'} left out.
        </Banner>
      ) : null}
      <Group>
        {s.exercises.map((e) => (
          <ListRow key={e.name} title={e.name} value={`${e.doneSets} ${e.doneSets === 1 ? 'set' : 'sets'}`} />
        ))}
      </Group>
      <AppText variant="secondary" color={colors.muted}>
        Saved on this phone. It will be ready to upload once accounts arrive.
      </AppText>
      <Button title="Done" onPress={() => router.dismissTo('/train')} />
    </Screen>
  );
}
