// T037 — exercise picker (FR-018): substring search that never blocks typing, muscle filter,
// recently used first when the search is empty.
import { router, Stack, useLocalSearchParams, type Href } from 'expo-router';
import { useDeferredValue, useEffect, useState } from 'react';
import { FlatList, Pressable, ScrollView, TextInput, View } from 'react-native';
import type { Exercise } from '../domain/types';
import { deliverPick } from '../state/picker';
import { useSession } from '../state/session';
import { AppText, Banner, Button, useTextScale } from '../ui/kit';
import { ExerciseRow } from '../ui/ExerciseRow';
import { colors, MIN_TARGET, radius, space, typeScale } from '../ui/theme';

const MUSCLES = ['chest', 'shoulders', 'triceps', 'biceps', 'lats', 'middle back', 'quadriceps', 'hamstrings', 'glutes', 'calves', 'abdominals', 'lower back', 'forearms', 'traps'];


export default function ExercisePicker() {
  const { workoutId } = useLocalSearchParams<{ workoutId?: string }>();
  const { repo } = useSession();
  const scale = useTextScale();
  const [text, setText] = useState('');
  const [muscle, setMuscle] = useState<string | null>(null);
  const [results, setResults] = useState<Exercise[]>([]);
  const [error, setError] = useState<string | null>(null);
  const deferredText = useDeferredValue(text);

  useEffect(() => {
    let live = true;
    repo.searchExercises({ text: deferredText, muscle: muscle ?? undefined }).then((r) => live && setResults(r));
    return () => {
      live = false;
    };
  }, [repo, deferredText, muscle]);

  const pick = async (e: Exercise) => {
    try {
      if (!workoutId) {
        deliverPick(e);
        router.back();
        return;
      }
      await repo.addEntry(workoutId, e.id);
      router.back();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Not saved. Try again.');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <Stack.Screen options={{ title: workoutId ? 'Add exercise' : 'Choose exercise', presentation: 'modal' }} />
      <View style={{ padding: space.lg, paddingBottom: space.sm, gap: space.sm }}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Search, e.g. bench or curl"
          placeholderTextColor={colors.faint}
          autoFocus
          autoCorrect={false}
          autoCapitalize="none"
          clearButtonMode="while-editing"
          keyboardAppearance="dark"
          returnKeyType="search"
          accessibilityLabel="Search exercises"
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
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.xs }} keyboardShouldPersistTaps="handled">
          {MUSCLES.map((m) => {
            const on = m === muscle;
            return (
              <Pressable
                key={m}
                onPress={() => setMuscle(on ? null : m)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`Filter by ${m}`}
                style={{
                  minHeight: 34,
                  paddingHorizontal: space.md,
                  borderRadius: radius.pill,
                  justifyContent: 'center',
                  backgroundColor: on ? colors.accent : colors.surfaceRaised,
                }}
              >
                <AppText variant="secondary" weight="600" color={on ? colors.onAccent : colors.muted}>
                  {m[0].toUpperCase() + m.slice(1)}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>
        {error ? <Banner tone="danger">{error}</Banner> : null}
        {!text.trim() && !muscle ? (
          <AppText variant="caption" color={colors.muted}>
            RECENT FIRST, THEN A–Z
          </AppText>
        ) : null}
      </View>
      <FlatList
        data={results}
        keyExtractor={(e) => e.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: 60 }}
        ListEmptyComponent={
          <View style={{ gap: space.sm }}>
          <AppText color={colors.muted} style={{ paddingVertical: space.lg }}>
            No exercise matches “{text.trim()}”.
          </AppText>
          <Button title="Create it as your own exercise" variant="secondary" onPress={() => router.push({ pathname: '/exercise/edit' as never, params: { name: text.trim() } })} />
          </View>
        }
        renderItem={({ item }) => (
          <ExerciseRow item={item} actionLabel={workoutId ? 'Add' : 'Choose'} onPress={() => void pick(item)} onInfo={() => router.push(`/exercise/${item.id}` as Href)} />
        )}
      />
    </View>
  );
}
