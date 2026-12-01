// T312 — estimated training volume by region (FR-406–FR-408, TR-07, TR-07A, research R33).
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import Body from 'react-native-body-highlighter';
import { addDays, formatDayDate, todayLocal } from '../../../domain/dates';
import { SLUG_LABEL, type FigureSlug } from '../../../domain/muscles';
import { BAND_LABEL, muscleScores, type Band, type PWorkout } from '../../../domain/progress';
import { useScoped, useSession } from '../../../state/session';
import { Chips } from '../../../ui/Chips';
import { AppText, Button, Card, Screen, SectionHeader, useTextScale } from '../../../ui/kit';
import { fmtNumber } from '../../../ui/progressFormat';
import { colors, MIN_TARGET, radius, space } from '../../../ui/theme';

type Window = '7 days' | '30 days' | 'Custom';
const WINDOWS: readonly Window[] = ['7 days', '30 days', 'Custom'];
/** Band colours 1–4 (0 uses the figure's default fill). */
const BAND_COLORS = ['#5A4C36', '#8C7550', '#C2A271', colors.accent];

export default function MuscleMap() {
  const { repo, settings } = useSession();
  const scale = useTextScale();
  const today = todayLocal();
  const [win, setWin] = useState<Window>('7 days');
  const [from, setFrom] = useState(addDays(today, -13));
  const [to, setTo] = useState(today);
  const [region, setRegion] = useState<FigureSlug | null>(null);

  const range = useMemo(
    () => (win === '7 days' ? { from: addDays(today, -6), to: today } : win === '30 days' ? { from: addDays(today, -29), to: today } : { from, to }),
    [win, from, to, today],
  );

  const { data } = useScoped<PWorkout[]>(['finishedWorkouts', 'exercises'], () => repo.progressWorkouts(range.from, range.to), [range.from, range.to]);
  const result = useMemo(() => (data ? muscleScores(data, range) : null), [data, range]);
  const regions = result?.regions ?? [];
  const selected = regions.find((r) => r.slug === region) ?? null;
  const figureData = regions.map((r) => ({ slug: r.slug, intensity: r.band }));
  const size = scale > 1.5 ? 0.62 : 0.72;
  const totalSets = (data ?? []).reduce((n, w) => n + w.entries.reduce((k, e) => k + e.sets.length, 0), 0);

  const stepper = (label: string, value: string, set: (d: string) => void, min: string, max: string) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
      <AppText style={{ width: 48 }}>{label}</AppText>
      <Button title="‹" variant="secondary" compact disabled={value <= min} onPress={() => set(addDays(value, -1))} accessibilityLabel={`${label} one day earlier`} />
      <AppText weight="600" style={{ flex: 1, textAlign: 'center' }}>
        {formatDayDate(value)}
      </AppText>
      <Button title="›" variant="secondary" compact disabled={value >= max} onPress={() => set(addDays(value, 1))} accessibilityLabel={`${label} one day later`} />
    </View>
  );

  return (
    <Screen>
      <Chips options={WINDOWS} value={win} onChange={(w) => w && (setWin(w), setRegion(null))} label="Period" format={(w) => (w === 'Custom' ? 'Custom' : `Last ${w}`)} />
      {win === 'Custom' ? (
        <Card>
          {stepper('From', from, setFrom, '2000-01-01', to)}
          {stepper('To', to, setTo, from, today)}
        </Card>
      ) : null}

      <Card>
        <AppText variant="secondary" color={colors.muted}>
          Estimated training volume by region, {formatDayDate(range.from)} to {formatDayDate(range.to)}. Each completed working set counts 1 for its main muscles and 0.5 for
          the others, from your set logs and the catalog&apos;s muscle tags.
        </AppText>
        <View
          style={{ flexDirection: 'row', justifyContent: 'center', gap: space.sm }}
          accessible
          accessibilityLabel={
            regions.length
              ? `Muscle map. ${regions.map((r) => `${SLUG_LABEL[r.slug]} ${fmtNumber(r.score)}`).join(', ')}`
              : 'Muscle map. No completed working sets in this period.'
          }
        >
          {(['front', 'back'] as const).map((side) => (
            <View key={side} style={{ alignItems: 'center' }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
              <Body
                data={figureData}
                side={side}
                gender={settings.bodyFigure}
                scale={size}
                colors={BAND_COLORS}
                defaultFill="#3a3a40"
                border="none"
                onBodyPartPress={(b) => b.slug && setRegion(b.slug as FigureSlug)}
              />
              <AppText variant="caption" color={colors.faint}>
                {side === 'front' ? 'Front' : 'Back'}
              </AppText>
            </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }} accessible accessibilityLabel="Legend: sets per region, 0, under 3, 3 to 6, 6 to 10, 10 or more">
          {([0, 1, 2, 3, 4] as Band[]).map((b) => (
            <View key={b} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <View style={{ width: 14, height: 14, borderRadius: 3, backgroundColor: b === 0 ? '#3a3a40' : BAND_COLORS[b - 1] }} />
              <AppText variant="caption" color={colors.muted}>
                {BAND_LABEL[b]}
              </AppText>
            </View>
          ))}
        </View>
      </Card>

      {selected ? (
        <Card>
          <AppText weight="600">
            {SLUG_LABEL[selected.slug]} · {fmtNumber(selected.score)} sets
          </AppText>
          {selected.contributions.map((c) => (
            <AppText key={c.exerciseName} variant="secondary">
              {c.exerciseName}: {c.sets} {c.sets === 1 ? 'set' : 'sets'} × {fmtNumber(c.credit / c.sets)} = {fmtNumber(c.credit)}
            </AppText>
          ))}
          <Button title="Close" variant="secondary" compact onPress={() => setRegion(null)} />
        </Card>
      ) : null}

      <SectionHeader title="By region" />
      {regions.length ? (
        <View style={{ gap: space.xs }}>
          {regions.map((r) => (
            <Pressable
              key={r.slug}
              onPress={() => setRegion(r.slug)}
              accessibilityRole="button"
              accessibilityLabel={`${SLUG_LABEL[r.slug]}, ${fmtNumber(r.score)} sets, band ${BAND_LABEL[r.band]}. Show exercises`}
              style={({ pressed }) => ({
                minHeight: MIN_TARGET,
                flexDirection: 'row',
                alignItems: 'center',
                alignContent: 'center',
                flexWrap: 'wrap',
                gap: space.sm,
                paddingHorizontal: space.md,
                borderRadius: radius.md,
                backgroundColor: pressed || r.slug === region ? colors.surfacePressed : colors.surface,
              })}
            >
              <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: BAND_COLORS[r.band - 1] ?? '#3a3a40' }} />
              <AppText style={{ flex: 1 }}>{SLUG_LABEL[r.slug]}</AppText>
              <AppText tabular weight="600">
                {fmtNumber(r.score)}
              </AppText>
            </Pressable>
          ))}
        </View>
      ) : (
        <AppText color={colors.muted}>{data ? 'No completed working sets in this period.' : ' '}</AppText>
      )}
      {result && result.unmappedSets ? (
        <AppText variant="secondary" color={colors.muted}>
          {result.unmappedSets} {result.unmappedSets === 1 ? 'set' : 'sets'} of exercises without muscle tags are not shown on the figure.
        </AppText>
      ) : null}
      {data ? (
        <AppText variant="caption" color={colors.faint}>
          {totalSets} working {totalSets === 1 ? 'set' : 'sets'} in {data.length} {data.length === 1 ? 'workout' : 'workouts'}.
        </AppText>
      ) : null}
    </Screen>
  );
}
