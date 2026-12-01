// T050 — routine editor (FR-019, FR-020): name, exercises via the picker, reorder, set count,
// rep or time target by logging type, optional load and unit, RIR range, rest rule; delete with a
// named confirmation. Validation messages come from the repository.
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { formatTenths, parseLoad } from '../../domain/units';
import type { Exercise, RestMode, Unit } from '../../domain/types';
import { RepositoryError, type RoutineItemInput } from '../../data/repository';
import { onNextPick } from '../../state/picker';
import { useSession } from '../../state/session';
import { AppText, Banner, Button, Card, confirm, NumberField, Screen, Segmented, useTextScale } from '../../ui/kit';
import { colors, MIN_TARGET, radius, space, typeScale } from '../../ui/theme';

type Draft = {
  key: string;
  exercise: Exercise;
  sets: string;
  target: string;
  load: string;
  unit: Unit;
  rirMin: string;
  rirMax: string;
  restMode: RestMode;
  rest: string;
};

let nextKey = 0;
const blank = (exercise: Exercise, unit: Unit): Draft => ({
  key: `k${nextKey++}`,
  exercise,
  sets: '3',
  target: exercise.loggingType === 'seconds' ? '30' : '10',
  load: '',
  unit,
  rirMin: '',
  rirMax: '',
  restMode: 'default',
  rest: '',
});

const num = (t: string) => (t.trim() === '' ? null : /^\d+$/.test(t.trim()) ? Number(t.trim()) : NaN);

function toInput(d: Draft): RoutineItemInput {
  const seconds = d.exercise.loggingType === 'seconds';
  const load = d.load.trim() === '' ? null : (parseLoad(d.load) ?? NaN);
  return {
    exerciseId: d.exercise.id,
    setCount: num(d.sets) ?? NaN,
    targetReps: seconds ? null : num(d.target),
    targetSeconds: seconds ? num(d.target) : null,
    targetLoadTenths: d.exercise.loggingType === 'weight_reps' ? load : null,
    targetUnit: d.exercise.loggingType === 'weight_reps' && load != null ? d.unit : null,
    targetRirMin: seconds ? null : num(d.rirMin),
    targetRirMax: seconds ? null : num(d.rirMax),
    restMode: d.restMode,
    restSeconds: d.restMode === 'custom' ? num(d.rest) : null,
  };
}

export default function RoutineEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const { repo, settings } = useSession();
  const scale = useTextScale();
  const [name, setName] = useState('');
  const [items, setItems] = useState<Draft[]>([]);
  const [error, setError] = useState<{ message: string; index?: number } | null>(null);
  const [loaded, setLoaded] = useState(isNew);

  useEffect(() => {
    if (isNew) return;
    repo.getRoutine(id).then((r) => {
      setName(r.name);
      setItems(
        r.items.map((i) => ({
          key: `k${nextKey++}`,
          exercise: i.exercise,
          sets: String(i.setCount),
          target: String(i.exercise.loggingType === 'seconds' ? (i.targetSeconds ?? '') : (i.targetReps ?? '')),
          load: i.targetLoadTenths != null ? formatTenths(i.targetLoadTenths) : '',
          unit: i.targetUnit ?? settings.unit ?? 'kg',
          rirMin: i.targetRirMin != null ? String(i.targetRirMin) : '',
          rirMax: i.targetRirMax != null ? String(i.targetRirMax) : '',
          restMode: i.restMode,
          rest: i.restSeconds != null ? String(i.restSeconds) : '',
        })),
      );
      setLoaded(true);
    });
  }, [id, isNew, repo, settings.unit]);

  const update = (key: string, patch: Partial<Draft>) => setItems((list) => list.map((d) => (d.key === key ? { ...d, ...patch } : d)));
  const move = (index: number, by: number) =>
    setItems((list) => {
      const next = [...list];
      const [d] = next.splice(index, 1);
      next.splice(index + by, 0, d);
      return next;
    });

  const addExercise = () => {
    onNextPick((e) => setItems((list) => [...list, blank(e, settings.unit ?? 'kg')]));
    router.push('/exercise-picker');
  };

  const save = async () => {
    try {
      setError(null);
      await repo.saveRoutine({ id: isNew ? undefined : id, name, items: items.map(toInput) });
      router.back();
    } catch (e) {
      if (e instanceof RepositoryError) setError({ message: e.message, index: e.detail?.index as number | undefined });
      else setError({ message: 'Not saved. Try again.' });
    }
  };

  const remove = () =>
    confirm(`Delete “${name}”?`, 'Workouts you already did with it are kept.', 'Delete', async () => {
      await repo.deleteRoutine(id);
      router.back();
    });

  if (!loaded) return <Screen>{null}</Screen>;

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: isNew ? 'New routine' : 'Edit routine',
          headerRight: () => <Button title="Save" compact onPress={save} accessibilityLabel="Save routine" />,
        }}
      />
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="Routine name, e.g. Upper A"
        placeholderTextColor={colors.faint}
        keyboardAppearance="dark"
        maxLength={60}
        accessibilityLabel="Routine name"
        allowFontScaling={false}
        style={{
          minHeight: MIN_TARGET,
          borderRadius: radius.md,
          backgroundColor: colors.surfaceRaised,
          color: colors.text,
          paddingHorizontal: space.md,
          fontSize: typeScale.headline.size * scale,
          fontWeight: '600',
        }}
      />
      {error ? <Banner tone="danger">{error.index != null ? `Exercise ${error.index + 1}: ${error.message}` : error.message}</Banner> : null}
      {items.map((d, index) => {
        const seconds = d.exercise.loggingType === 'seconds';
        return (
          <Card key={d.key} style={error?.index === index ? { borderWidth: 1, borderColor: colors.danger } : undefined}>
            {/* FR-032: above 150 % text the reorder and remove controls move under the name. */}
            {scale > 1.5 ? (
              <AppText variant="headline">
                {index + 1}. {d.exercise.name}
              </AppText>
            ) : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <AppText variant="headline" style={{ flex: 1 }}>
                {scale > 1.5 ? '' : `${index + 1}. ${d.exercise.name}`}
              </AppText>
              <Pressable onPress={() => move(index, -1)} disabled={index === 0} accessibilityRole="button" accessibilityLabel={`Move ${d.exercise.name} up`} hitSlop={8} style={{ padding: 6, opacity: index === 0 ? 0.3 : 1 }}>
                <AppText color={colors.accent}>↑</AppText>
              </Pressable>
              <Pressable onPress={() => move(index, 1)} disabled={index === items.length - 1} accessibilityRole="button" accessibilityLabel={`Move ${d.exercise.name} down`} hitSlop={8} style={{ padding: 6, opacity: index === items.length - 1 ? 0.3 : 1 }}>
                <AppText color={colors.accent}>↓</AppText>
              </Pressable>
              <Pressable onPress={() => setItems((l) => l.filter((x) => x.key !== d.key))} accessibilityRole="button" accessibilityLabel={`Remove ${d.exercise.name}`} hitSlop={8} style={{ padding: 6 }}>
                <AppText color={colors.faint} variant="secondary">
                  Remove
                </AppText>
              </Pressable>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm }}>
              <NumberField value={d.sets} onChangeText={(t) => update(d.key, { sets: t })} accessibilityLabel="Number of sets" width={44} />
              <AppText variant="secondary" color={colors.muted}>
                sets ×
              </AppText>
              <NumberField value={d.target} onChangeText={(t) => update(d.key, { target: t })} accessibilityLabel={seconds ? 'Target seconds' : 'Target reps'} width={52} />
              <AppText variant="secondary" color={colors.muted}>
                {seconds ? 's' : 'reps'}
              </AppText>
              {d.exercise.loggingType === 'weight_reps' ? (
                <>
                  <AppText variant="secondary" color={colors.muted}>
                    @
                  </AppText>
                  <NumberField value={d.load} onChangeText={(t) => update(d.key, { load: t })} accessibilityLabel={`Target load in ${d.unit}, optional`} placeholder="load" decimal width={60} />
                  <Pressable
                    onPress={() => update(d.key, { unit: d.unit === 'kg' ? 'lb' : 'kg' })}
                    accessibilityRole="button"
                    accessibilityLabel={`Target unit ${d.unit}, switch`}
                    hitSlop={6}
                    style={{ paddingHorizontal: 8, paddingVertical: 6, borderRadius: radius.sm, backgroundColor: colors.surfaceRaised }}
                  >
                    <AppText variant="secondary" weight="600">
                      {d.unit}
                    </AppText>
                  </Pressable>
                </>
              ) : null}
            </View>
            {!seconds ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <AppText variant="secondary" color={colors.muted}>
                  Target RIR
                </AppText>
                <NumberField value={d.rirMin} onChangeText={(t) => update(d.key, { rirMin: t })} accessibilityLabel="Lowest target reps in reserve, optional" placeholder="–" width={40} />
                <AppText variant="secondary" color={colors.muted}>
                  to
                </AppText>
                <NumberField value={d.rirMax} onChangeText={(t) => update(d.key, { rirMax: t })} accessibilityLabel="Highest target reps in reserve, optional" placeholder="–" width={40} />
              </View>
            ) : null}
            <Segmented
              accessibilityLabel="Rest after each set"
              value={d.restMode}
              onChange={(m) => update(d.key, { restMode: m })}
              options={[
                { value: 'default', label: `Rest ${settings.defaultRestSeconds} s` },
                { value: 'custom', label: 'Custom' },
                { value: 'off', label: 'No rest' },
              ]}
            />
            {d.restMode === 'custom' ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <NumberField value={d.rest} onChangeText={(t) => update(d.key, { rest: t })} accessibilityLabel="Rest seconds" placeholder="90" width={60} />
                <AppText variant="secondary" color={colors.muted}>
                  seconds (15–600)
                </AppText>
              </View>
            ) : null}
          </Card>
        );
      })}
      <Button title="Add exercise" variant="secondary" onPress={addExercise} />
      {!isNew ? <Button title="Delete routine" variant="danger" onPress={remove} style={{ marginTop: space.lg }} /> : null}
    </Screen>
  );
}
