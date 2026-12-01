// T408 — create or edit a goal (FR-501).
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { addDays, formatDayDate, todayLocal } from '../../../domain/dates';
import type { Exercise, Unit } from '../../../domain/types';
import { parseLoad } from '../../../domain/units';
import { onNextPick } from '../../../state/picker';
import { useSession } from '../../../state/session';
import { AppText, Banner, Button, Card, confirm, NumberField, Screen, Segmented } from '../../../ui/kit';
import { colors, space } from '../../../ui/theme';

export default function GoalEdit() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { repo, settings } = useSession();
  const [exercise, setExercise] = useState<{ id: string; name: string } | null>(null);
  const [load, setLoad] = useState('');
  const [unit, setUnit] = useState<Unit>(settings.unit ?? 'kg');
  const [reps, setReps] = useState('5');
  const [deadline, setDeadline] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    void repo.listGoals().then((gs) => {
      const g = gs.find((x) => x.id === id);
      if (!g) return;
      setExercise({ id: g.exerciseId, name: g.exerciseName });
      setLoad(String(g.targetLoadTenths / 10));
      setUnit(g.targetUnit);
      setReps(String(g.minReps));
      setDeadline(g.deadline);
    });
  }, [id, repo]);

  const choose = () => {
    onNextPick((e: Exercise) => {
      if (e.loggingType !== 'weight_reps') setError('Goals are for weighted exercises. Choose one logged with weight and reps.');
      else {
        setError(null);
        setExercise({ id: e.id, name: e.name });
      }
    });
    router.push('/exercise-picker');
  };

  const save = async () => {
    try {
      const tenths = parseLoad(load);
      if (!exercise) throw new Error('Choose an exercise.');
      if (tenths == null) throw new Error('Enter a target load, like 100 or 102.5.');
      await repo.saveGoal({ id, exerciseId: exercise.id, targetLoadTenths: tenths, targetUnit: unit, minReps: Number(reps), deadline });
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Not saved.');
    }
  };

  const today = todayLocal();
  return (
    <Screen>
      <Stack.Screen options={{ title: id ? 'Edit goal' : 'New goal' }} />
      {error ? <Banner tone="danger">{error}</Banner> : null}
      <Card>
        <Button title={exercise ? exercise.name : 'Choose a weighted exercise'} variant="secondary" onPress={choose} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <AppText style={{ flex: 1 }}>Target load</AppText>
          <NumberField value={load} onChangeText={setLoad} decimal width={96} placeholder="100" accessibilityLabel="Target load" />
        </View>
        <Segmented accessibilityLabel="Target unit" options={[{ value: 'kg', label: 'kg' }, { value: 'lb', label: 'lb' }]} value={unit} onChange={setUnit} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <AppText style={{ flex: 1 }}>Minimum reps</AppText>
          <NumberField value={reps} onChangeText={setReps} width={96} accessibilityLabel="Minimum reps" />
        </View>
      </Card>
      <Card>
        <AppText>Deadline (optional)</AppText>
        {deadline ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <Button title="−1 week" variant="secondary" compact disabled={deadline <= today} onPress={() => setDeadline(addDays(deadline, -7))} />
            <AppText weight="600" style={{ flex: 1, textAlign: 'center' }}>
              {formatDayDate(deadline)}
            </AppText>
            <Button title="+1 week" variant="secondary" compact onPress={() => setDeadline(addDays(deadline, 7))} />
          </View>
        ) : (
          <AppText variant="secondary" color={colors.muted}>
            No deadline.
          </AppText>
        )}
        <Button title={deadline ? 'Remove deadline' : 'Add a deadline in 8 weeks'} variant="secondary" compact onPress={() => setDeadline(deadline ? null : addDays(today, 56))} />
      </Card>
      <Button title="Save goal" onPress={() => void save()} />
      {id ? (
        <Button
          title="Delete goal"
          variant="danger"
          onPress={() =>
            confirm('Delete this goal?', 'Your logged sets are not affected.', 'Delete', () => {
              void repo.deleteGoal(id).then(() => router.back());
            })
          }
        />
      ) : null}
    </Screen>
  );
}
