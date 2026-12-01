// T216, T220, T224 — "How to perform" (photos, numbered steps, muscle figure), the exercise's
// history, and rename/archive for custom exercises (FR-308, FR-311, FR-315–FR-318).
import { router, Stack, useLocalSearchParams, type Href } from 'expo-router';
import { Alert, View } from 'react-native';
import { formatDayDate } from '../../domain/dates';
import { formatLoad } from '../../domain/format';
import { useScoped, useSession } from '../../state/session';
import { BodyFigure } from '../../ui/BodyFigure';
import { TYPE_LABEL } from '../../ui/ExerciseRow';
import { FormPhotos } from '../../ui/FormPhotos';
import { AppText, Button, Card, Screen, SectionHeader } from '../../ui/kit';
import { colors, space } from '../../ui/theme';

export default function ExerciseInfo() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { repo, settings } = useSession();
  const { data } = useScoped(['exercises', 'finishedWorkouts'], async () => ({
    ex: await repo.getExercise(id).catch(() => null),
    sessions: await repo.exerciseHistory(id),
  }), [id]);
  if (!data) return <Screen>{null}</Screen>;
  const { ex, sessions } = data;
  if (!ex) {
    return (
      <Screen>
        <AppText color={colors.muted}>This exercise is not in your library.</AppText>
      </Screen>
    );
  }
  const unit = settings.unit ?? 'kg';
  const steps = ex.instructions.split('\n').map((s) => s.trim()).filter(Boolean);

  const archive = async () => {
    try {
      await repo.setExerciseArchived(ex.id, !ex.archived);
    } catch (e) {
      Alert.alert('Not saved', e instanceof Error ? e.message : 'Try again.');
    }
  };
  const remove = () =>
    Alert.alert(`Delete ${ex.name}?`, 'It has never been used, so nothing else changes.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await repo.deleteCustomExercise(ex.id);
            router.back();
          } catch (e) {
            Alert.alert('Not deleted', e instanceof Error ? e.message : 'Try again.');
          }
        },
      },
    ]);

  return (
    <Screen>
      <Stack.Screen options={{ title: ex.name, headerBackTitle: 'Back' }} />
      <AppText variant="secondary" color={colors.muted}>
        {[ex.custom ? 'Your exercise' : ex.category, ex.equipment !== 'other' && ex.equipment !== 'unknown' ? ex.equipment : null, TYPE_LABEL[ex.loggingType], ex.archived ? 'Archived' : null]
          .filter(Boolean)
          .join(' · ')}
      </AppText>

      <SectionHeader title="How to perform" />
      {!ex.custom ? <FormPhotos sourceId={ex.sourceId} name={ex.name} /> : null}
      <Card>
        {steps.length ? (
          steps.map((s, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: space.sm }}>
              <AppText weight="700" color={colors.accent} tabular style={{ width: 22 }}>
                {i + 1}
              </AppText>
              <AppText style={{ flex: 1 }}>{s}</AppText>
            </View>
          ))
        ) : (
          <AppText color={colors.muted}>No written steps for this exercise yet.</AppText>
        )}
      </Card>
      <Card>
        <AppText weight="600">Muscles worked</AppText>
        <BodyFigure
          primary={ex.primaryMuscles}
          secondary={ex.secondaryMuscles}
          figure={settings.bodyFigure}
          onFigureChange={(f) => void repo.updateSettings({ bodyFigure: f })}
        />
      </Card>

      <SectionHeader title="History" />
      {sessions.length === 0 ? (
        <AppText color={colors.muted}>Not logged yet.</AppText>
      ) : (
        sessions.slice(0, 20).map((s) => (
          <Card key={s.workoutId}>
            <AppText weight="600">
              {formatDayDate(s.workoutDate)}
            </AppText>
            <AppText variant="secondary" color={colors.muted} tabular>
              {s.sets
                .map((x) =>
                  ex.loggingType === 'weight_reps' && x.actualLoadTenths != null && x.actualUnit
                    ? `${formatLoad(x.actualLoadTenths, x.actualUnit, unit, false)} × ${x.actualReps}`
                    : ex.loggingType === 'reps'
                      ? `${x.actualReps} reps`
                      : `${x.actualSeconds} s`,
                )
                .join(', ')}
            </AppText>
            <Button title="Open workout" variant="ghost" compact onPress={() => router.push(`/history/${s.workoutId}` as Href)} />
          </Card>
        ))
      )}

      {ex.custom ? (
        <>
          <SectionHeader title="Your exercise" />
          <Button title="Rename or edit" variant="secondary" onPress={() => router.push({ pathname: '/exercise/edit' as never, params: { id: ex.id } })} />
          <Button title={ex.archived ? 'Restore from archive' : 'Archive'} variant="secondary" onPress={() => void archive()} />
          {!ex.everUsed && sessions.length === 0 ? <Button title="Delete" variant="danger" onPress={remove} /> : null}
        </>
      ) : null}
    </Screen>
  );
}
