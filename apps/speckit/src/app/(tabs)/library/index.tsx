// T219 — the exercise library: search by name, muscle and equipment, custom exercises, and a way
// to add one (FR-314). Tapping an exercise opens "How to perform" and its history.
import { router, Stack, type Href } from 'expo-router';
import { useDeferredValue, useEffect, useState } from 'react';
import { FlatList, Switch, TextInput, View } from 'react-native';
import type { Exercise } from '../../../domain/types';
import { useSession } from '../../../state/session';
import { Chips, MUSCLE_FILTERS } from '../../../ui/Chips';
import { ExerciseRow } from '../../../ui/ExerciseRow';
import { AppText, Button, useTextScale } from '../../../ui/kit';
import { colors, MIN_TARGET, radius, space, typeScale } from '../../../ui/theme';

const EQUIPMENT = ['barbell', 'dumbbell', 'body only', 'machine', 'cable', 'kettlebells', 'bands', 'other'] as const;

export default function Library() {
  const { repo, bus } = useSession();
  const scale = useTextScale();
  const [text, setText] = useState('');
  const [muscle, setMuscle] = useState<string | null>(null);
  const [equipment, setEquipment] = useState<(typeof EQUIPMENT)[number] | null>(null);
  const [archived, setArchived] = useState(false);
  const [results, setResults] = useState<Exercise[]>([]);
  const [tick, setTick] = useState(0);
  const deferred = useDeferredValue(text);

  useEffect(() => bus.subscribe(['exercises'], () => setTick((t) => t + 1)), [bus]);
  useEffect(() => {
    let live = true;
    repo
      .searchExercises({ text: deferred, muscle: muscle ?? undefined, equipment: equipment ?? undefined, includeArchived: archived })
      .then((r) => live && setResults(r));
    return () => {
      live = false;
    };
  }, [repo, deferred, muscle, equipment, archived, tick]);

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => <Button title="New" compact onPress={() => router.push('/exercise/edit' as Href)} accessibilityLabel="New custom exercise" />,
        }}
      />
      <FlatList
        data={results}
        keyExtractor={(e) => e.id}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={{ flex: 1, backgroundColor: colors.canvas }}
        contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: 120 }}
        ListHeaderComponent={
          <View style={{ gap: space.sm, paddingVertical: space.sm }}>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Search, e.g. dip or row"
              placeholderTextColor={colors.faint}
              autoCorrect={false}
              autoCapitalize="none"
              clearButtonMode="while-editing"
              keyboardAppearance="dark"
              accessibilityLabel="Search the library"
              allowFontScaling={false}
              style={{ minHeight: MIN_TARGET, borderRadius: radius.md, backgroundColor: colors.surfaceRaised, color: colors.text, paddingHorizontal: space.md, fontSize: typeScale.body.size * scale }}
            />
            <Chips options={MUSCLE_FILTERS} value={muscle} onChange={setMuscle} label="Muscle" />
            <Chips options={EQUIPMENT} value={equipment} onChange={setEquipment} label="Equipment" />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: MIN_TARGET }}>
              <AppText variant="secondary" color={colors.muted} style={{ flex: 1 }}>
                Show archived exercises
              </AppText>
              <Switch value={archived} onValueChange={setArchived} trackColor={{ true: colors.accent, false: colors.surfacePressed }} accessibilityLabel="Show archived exercises" />
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={{ gap: space.sm, paddingVertical: space.lg }}>
            <AppText color={colors.muted}>No exercise matches. You can add your own.</AppText>
            <Button title="New exercise" variant="secondary" onPress={() => router.push({ pathname: '/exercise/edit' as never, params: { name: text.trim() } })} />
          </View>
        }
        renderItem={({ item }) => <ExerciseRow item={item} actionLabel="Open" onPress={() => router.push(`/exercise/${item.id}` as Href)} />}
      />
    </>
  );
}
