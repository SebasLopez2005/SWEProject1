// T307, T309 — one exercise over time and weekly volume (FR-401–FR-405, research R31, R32, R34).
import { router, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { formatDayDate, formatShortDate, todayLocal } from '../../../domain/dates';
import {
  compareLastTwo,
  exerciseSeries,
  PERIOD_LABEL,
  periodRange,
  weeklyVolume,
  type Period,
  type PWorkout,
} from '../../../domain/progress';
import type { Exercise, LoggingType, Unit } from '../../../domain/types';
import { fmtNumber, formatValue } from '../../../ui/progressFormat';
import { onNextPick } from '../../../state/picker';
import { useScoped, useSession } from '../../../state/session';
import { BarChart } from '../../../ui/charts/BarChart';
import { DataTable } from '../../../ui/charts/DataTable';
import { LineChart, type ChartPoint } from '../../../ui/charts/LineChart';
import { Chips } from '../../../ui/Chips';
import { AppText, Button, Card, Screen, SectionHeader } from '../../../ui/kit';
import { colors, space } from '../../../ui/theme';

const PERIODS: readonly Period[] = ['4w', '12w', '1y', 'all'];
const SCOPES = ['finishedWorkouts', 'exercises'] as const;

const axisName = (type: LoggingType) => (type === 'weight_reps' ? 'Volume' : type === 'reps' ? 'Total reps' : 'Total seconds');

type Loaded = { workouts: PWorkout[]; earliest: string | null; today: string; defaultExercise: { id: string; name: string; type: LoggingType } | null };

export default function ProgressScreen() {
  const { repo, settings } = useSession();
  const unit: Unit = settings.unit ?? 'kg';
  const [period, setPeriod] = useState<Period>('12w');
  const [chosen, setChosen] = useState<Exercise | null>(null);
  const [point, setPoint] = useState<string | null>(null);
  const [week, setWeek] = useState<string | null>(null);

  const { data } = useScoped<Loaded>(
    SCOPES,
    async () => {
      const today = todayLocal();
      const earliest = await repo.earliestFinishedDate();
      const range = periodRange(period, today, earliest);
      const workouts = range ? await repo.progressWorkouts(range.from, range.to) : [];
      // Default exercise: the first weighted exercise of the most recent workout in the period.
      const last = [...workouts].reverse().flatMap((w) => w.entries);
      const pick = last.find((e) => e.loggingType === 'weight_reps') ?? last[0];
      return { workouts, earliest, today, defaultExercise: pick ? { id: pick.exerciseId, name: pick.exerciseName, type: pick.loggingType } : null };
    },
    [period],
  );

  const ex = useMemo(() => (chosen ? { id: chosen.id, name: chosen.name, type: chosen.loggingType } : (data?.defaultExercise ?? null)), [chosen, data]);
  const range = useMemo(() => (data ? periodRange(period, data.today, data.earliest) : null), [data, period]);

  const series = useMemo(() => (data && ex && range ? exerciseSeries(data.workouts, ex.id, unit, range) : []), [data, ex, range, unit]);
  const points: ChartPoint[] = series.map((p) => ({
    key: p.workoutId,
    value: p.value,
    label: formatShortDate(p.date),
    a11y: `${formatDayDate(p.date)}, ${formatValue(p.value, ex!.type, unit)}`,
  }));
  const selected = series.find((p) => p.workoutId === point) ?? null;

  const weeks = useMemo(() => (data && range ? weeklyVolume(data.workouts, unit, range, data.today) : []), [data, range, unit]);
  const bars: ChartPoint[] = weeks.map((w) => ({
    key: w.weekStart,
    value: w.value,
    label: formatShortDate(w.weekStart),
    a11y: `Week of ${formatDayDate(w.weekStart)}${w.partial ? ', so far' : ''}, ${fmtNumber(w.value)} ${unit}`,
  }));
  const selectedWeek = weeks.find((w) => w.weekStart === week) ?? null;
  const dates = new Map((data?.workouts ?? []).map((w) => [w.id, w.date]));

  const chooseExercise = () => {
    onNextPick((e) => {
      setChosen(e);
      setPoint(null);
    });
    router.push('/exercise-picker');
  };

  let summary = '';
  if (ex && series.length === 0) summary = `No ${ex.name} in the last ${PERIOD_LABEL[period].toLowerCase()}.`;
  else if (ex && series.length === 1) summary = `Two workouts are needed to show a trend. ${formatDayDate(series[0].date)}: ${formatValue(series[0].value, ex.type, unit)}.`;
  else if (ex && series.length > 1) {
    const first = series[0];
    const last = series[series.length - 1];
    const best = series.reduce((a, b) => (b.value > a.value ? b : a));
    const pct = first.value ? Math.round(((last.value - first.value) / first.value) * 100) : null;
    summary =
      `${series.length} workouts. ${formatShortDate(first.date)}: ${formatValue(first.value, ex.type, unit)}; ` +
      `${formatShortDate(last.date)}: ${formatValue(last.value, ex.type, unit)}` +
      (pct === null ? '. ' : ` (${pct >= 0 ? '+' : ''}${pct}%). `) +
      `Best: ${formatValue(best.value, ex.type, unit)} on ${formatShortDate(best.date)}.`;
  }

  return (
    <Screen>
      <Chips
        options={PERIODS}
        value={period}
        onChange={(p) => {
          if (p) setPeriod(p);
          setPoint(null);
          setWeek(null);
        }}
        label="Period"
        format={(p) => PERIOD_LABEL[p]}
      />

      {data && !data.earliest ? (
        <Card>
          <AppText color={colors.muted}>Finish a workout to see your progress here.</AppText>
        </Card>
      ) : null}

      <SectionHeader title="One exercise" />
      <Card>
        <Button title={ex ? ex.name : 'Choose an exercise'} variant="secondary" onPress={chooseExercise} accessibilityLabel={`Exercise: ${ex?.name ?? 'none'}. Change exercise`} />
        {ex ? (
          <>
            <AppText variant="caption" color={colors.muted}>
              {axisName(ex.type).toUpperCase()}
              {ex.type === 'weight_reps' ? ` (LOAD × REPS, ${unit.toUpperCase()})` : ''}
            </AppText>
            {points.length ? <LineChart points={points} selected={point} onSelect={setPoint} axisLabel={axisName(ex.type)} /> : null}
            <AppText variant="secondary">
              {summary}
            </AppText>
            {selected ? (
              <View style={{ gap: space.sm }}>
                <AppText weight="600">
                  {formatDayDate(selected.date)} · {formatValue(selected.value, ex.type, unit)}
                </AppText>
                <Button title="Open workout" variant="secondary" compact onPress={() => router.push(`/history/${selected.workoutId}` as Href)} />
              </View>
            ) : series.length > 1 ? (
              <AppText variant="caption" color={colors.faint}>
                Tap a point to see its date and value.
              </AppText>
            ) : null}
            {series.length ? (
              <DataTable
                title={`${ex.name} ${axisName(ex.type).toLowerCase()}`}
                columns={['Date', axisName(ex.type)]}
                rows={series.map((p) => [formatDayDate(p.date), formatValue(p.value, ex.type, unit)])}
              />
            ) : null}
          </>
        ) : null}
      </Card>

      <SectionHeader title="Weekly volume" />
      <Card>
        <AppText variant="caption" color={colors.muted}>
          ALL WEIGHTED EXERCISES, LOAD × REPS ({unit.toUpperCase()}), WEEKS START MONDAY
        </AppText>
        {bars.length ? <BarChart bars={bars} selected={week} onSelect={setWeek} dimKeys={weeks.filter((w) => w.partial).map((w) => w.weekStart)} /> : null}
        <AppText variant="secondary">{weeks.length ? compareLastTwo(weeks, unit, fmtNumber) : 'No weeks in this period yet.'}</AppText>
        {selectedWeek ? (
          <View style={{ gap: space.sm }}>
            <AppText weight="600">
              Week of {formatDayDate(selectedWeek.weekStart)}
              {selectedWeek.partial ? ' (so far)' : ''} · {fmtNumber(selectedWeek.value)} {unit}
            </AppText>
            {selectedWeek.workoutIds.length ? (
              selectedWeek.workoutIds.map((id) => (
                <Button key={id} title={`Open ${formatDayDate(dates.get(id) ?? '')}`} variant="secondary" compact onPress={() => router.push(`/history/${id}` as Href)} />
              ))
            ) : (
              <AppText variant="secondary" color={colors.muted}>
                No workouts this week.
              </AppText>
            )}
          </View>
        ) : null}
        {weeks.length ? (
          <DataTable
            title="Weekly volume"
            columns={['Week of', `Volume (${unit})`]}
            rows={weeks.map((w) => [`${formatDayDate(w.weekStart)}${w.partial ? ' (so far)' : ''}`, fmtNumber(w.value)])}
          />
        ) : null}
      </Card>
    </Screen>
  );
}
