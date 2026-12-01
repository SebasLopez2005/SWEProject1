// T042 — finish summary (FR-010, FR-024): date, duration, exercises, completed sets, weighted
// volume in the preferred unit, reps-only and timed work separately, dropped entries.
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Switch, TextInput, View } from 'react-native';
import { formatShortDate } from '../../../domain/dates';
import { formatDuration, summarize } from '../../../domain/summary';
import { formatTenths, roundOne } from '../../../domain/units';
import type { RoutineItemInput } from '../../../data/repository';
import { useScoped, useSession } from '../../../state/session';
import { AppText, Banner, Button, Card, Group, ListRow, Screen, SectionHeader, useTextScale } from '../../../ui/kit';
import { SyncBadge } from '../../../ui/SyncBadge';
import { colors, MIN_TARGET, radius, space, typeScale } from '../../../ui/theme';

export default function Summary() {
  const { id, dropped } = useLocalSearchParams<{ id: string; dropped?: string }>();
  const { repo, settings } = useSession();
  const { data: workout } = useScoped(['finishedWorkouts'], () => repo.getWorkout(id), [id]);
  const scale = useTextScale();
  const [name, setName] = useState('');
  const [useResults, setUseResults] = useState(false);
  const [preview, setPreview] = useState<RoutineItemInput[]>([]);
  const [saveState, setSaveState] = useState<{ ok: boolean; message: string } | null>(null);

  // FR-025: show what the routine will contain before saving (review step).
  useEffect(() => {
    let live = true;
    repo
      .previewRoutineFromWorkout(id, { useResultsAsTargets: useResults })
      .then((p) => live && setPreview(p))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [repo, id, useResults]);

  if (!workout) return <Screen>{null}</Screen>;
  const names = new Map(workout.entries.map((e) => [e.exercise.id, e.exercise.name]));
  const saveRoutine = async () => {
    try {
      const r = await repo.saveWorkoutAsRoutine(id, { name, useResultsAsTargets: useResults });
      setSaveState({ ok: true, message: `Saved as routine “${r.name}”. Start it from Train next time.` });
    } catch (e) {
      setSaveState({ ok: false, message: e instanceof Error ? e.message : 'Not saved. Try again.' });
    }
  };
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
            {s.warmupSets ? (
              <AppText variant="secondary" color={colors.muted}>
                + {s.warmupSets} warm-up
              </AppText>
            ) : null}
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
      <SyncBadge type="workout" id={workout.id} />
      {preview.length > 0 && !saveState?.ok ? (
        <>
          <SectionHeader title="Save as routine" />
          <Card>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Routine name"
              placeholderTextColor={colors.faint}
              keyboardAppearance="dark"
              maxLength={60}
              accessibilityLabel="Name for the new routine"
              allowFontScaling={false}
              style={{
                minHeight: MIN_TARGET,
                borderRadius: radius.md,
                backgroundColor: colors.surfaceRaised,
                color: colors.text,
                paddingHorizontal: space.md,
                fontSize: typeScale.body.size * scale,
              }}
            />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <AppText style={{ flex: 1 }}>Use today’s loads as targets</AppText>
              <Switch
                value={useResults}
                onValueChange={setUseResults}
                trackColor={{ true: colors.accent, false: colors.surfacePressed }}
                accessibilityLabel="Use today's loads as targets"
              />
            </View>
            {preview.map((i) => (
              <AppText key={i.exerciseId} variant="secondary" color={colors.muted}>
                {names.get(i.exerciseId)}: {i.setCount} ×{' '}
                {i.targetSeconds != null ? `${i.targetSeconds} s` : `${i.targetReps}`}
                {i.targetLoadTenths != null ? ` @ ${formatTenths(i.targetLoadTenths)} ${i.targetUnit}` : ''}
              </AppText>
            ))}
            <Button title="Save routine" variant="secondary" onPress={saveRoutine} />
          </Card>
        </>
      ) : null}
      {saveState ? <Banner tone={saveState.ok ? 'success' : 'danger'}>{saveState.message}</Banner> : null}
      <Button title="Done" onPress={() => router.dismissTo('/train')} />
    </Screen>
  );
}
