// T208, T211 — finished workouts, newest first, 30 at a time, with date-range and exercise
// filters (FR-301, FR-303).
import { router, type Href } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { addDays, formatDayDate, todayLocal } from '../../../domain/dates';
import type { Exercise } from '../../../domain/types';
import type { HistoryCursor, HistoryRow } from '../../../data/history';
import { onNextPick } from '../../../state/picker';
import { useSession } from '../../../state/session';
import { Chips } from '../../../ui/Chips';
import { AppText, Button, Card } from '../../../ui/kit';
import { colors, MIN_TARGET, space } from '../../../ui/theme';

type Period = '4 weeks' | '12 weeks' | '1 year';
const PERIODS: readonly Period[] = ['4 weeks', '12 weeks', '1 year'];
const DAYS: Record<Period, number> = { '4 weeks': 27, '12 weeks': 83, '1 year': 364 };

export default function History() {
  const { repo, bus } = useSession();
  const [period, setPeriod] = useState<Period | null>(null);
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [rows, setRows] = useState<HistoryRow[] | null>(null);
  const [next, setNext] = useState<HistoryCursor | null>(null);
  const [loading, setLoading] = useState(false);

  const filters = useCallback(() => {
    const today = todayLocal();
    return { from: period ? addDays(today, -DAYS[period]) : null, to: period ? today : null, exerciseId: exercise?.id ?? null };
  }, [period, exercise]);

  const load = useCallback(
    async (after: HistoryCursor | null) => {
      setLoading(true);
      const page = await repo.listHistory({ ...filters(), after });
      setRows((cur) => (after && cur ? [...cur, ...page.rows] : page.rows));
      setNext(page.next);
      setLoading(false);
    },
    [repo, filters],
  );

  useEffect(() => {
    const t = setTimeout(() => void load(null), 0);
    const unsub = bus.subscribe(['finishedWorkouts'], () => void load(null));
    return () => {
      clearTimeout(t);
      unsub();
    };
  }, [load, bus]);

  const pickExercise = () => {
    onNextPick((e) => setExercise(e));
    router.push('/exercise-picker');
  };

  const filtered = period !== null || exercise !== null;

  return (
    <FlatList
      data={rows ?? []}
      keyExtractor={(r) => r.id}
      contentInsetAdjustmentBehavior="automatic"
      style={{ flex: 1, backgroundColor: colors.canvas }}
      contentContainerStyle={{ padding: space.lg, paddingBottom: 120, gap: space.sm }}
      onEndReachedThreshold={0.4}
      onEndReached={() => {
        if (next && !loading) void load(next);
      }}
      ListHeaderComponent={
        <View style={{ gap: space.sm, marginBottom: space.xs }}>
          <Chips options={PERIODS} value={period} onChange={setPeriod} label="Show the last" format={(p) => `Last ${p}`} />
          <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center', flexWrap: 'wrap' }}>
            <Button
              title={exercise ? exercise.name : 'Any exercise'}
              variant="secondary"
              compact
              onPress={pickExercise}
              accessibilityLabel={exercise ? `Filtered to ${exercise.name}. Change exercise` : 'Filter by exercise'}
            />
            {filtered ? (
              <Button
                title="Clear"
                variant="ghost"
                compact
                onPress={() => {
                  setPeriod(null);
                  setExercise(null);
                }}
                accessibilityLabel="Clear filters"
              />
            ) : null}
          </View>
        </View>
      }
      ListEmptyComponent={
        rows === null ? undefined : (
          <Card>
            <AppText color={colors.muted}>
              {filtered ? 'No workouts match these filters.' : 'No finished workouts yet. Start one from Train; it appears here when you finish it.'}
            </AppText>
            {filtered ? (
              <Button
                title="Clear filters"
                variant="secondary"
                onPress={() => {
                  setPeriod(null);
                  setExercise(null);
                }}
              />
            ) : null}
          </Card>
        )
      }
      renderItem={({ item }) => {
        const names = item.names.join(', ') + (item.moreCount ? ` and ${item.moreCount} more` : '');
        return (
          <Pressable
            onPress={() => router.push(`/history/${item.id}` as Href)}
            accessibilityRole="button"
            accessibilityLabel={`${formatDayDate(item.workoutDate)}. ${names}. ${item.doneSets} sets`}
            style={({ pressed }) => ({
              minHeight: MIN_TARGET,
              padding: space.md,
              borderRadius: 14,
              backgroundColor: pressed ? colors.surfacePressed : colors.surface,
              gap: 2,
            })}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.sm }}>
              <AppText weight="600" style={{ flexShrink: 1 }}>
                {item.routineName ?? formatDayDate(item.workoutDate)}
              </AppText>
              <AppText variant="secondary" color={colors.muted} tabular>
                {item.doneSets} {item.doneSets === 1 ? 'set' : 'sets'}
              </AppText>
            </View>
            {item.routineName ? (
              <AppText variant="caption" color={colors.faint}>
                {formatDayDate(item.workoutDate)}
              </AppText>
            ) : null}
            <AppText variant="secondary" color={colors.muted}>
              {names}
            </AppText>
          </Pressable>
        );
      }}
      ListFooterComponent={next ? <AppText variant="caption" color={colors.faint} style={{ textAlign: 'center', padding: space.md }}>Loading more…</AppText> : undefined}
    />
  );
}
