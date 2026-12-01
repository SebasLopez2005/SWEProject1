// T408 — lift goals with progress (FR-501, FR-502, TR-09).
import { router, type Href } from 'expo-router';
import { View } from 'react-native';
import { formatDayDate } from '../../../domain/dates';
import type { GoalStatus } from '../../../domain/goals';
import type { Goal } from '../../../data/p5';
import { formatWeight } from '../../../domain/units';
import { useScoped, useSession } from '../../../state/session';
import { AppText, Button, Card, Screen } from '../../../ui/kit';
import { colors, radius, space } from '../../../ui/theme';

export default function Goals() {
  const { repo, settings } = useSession();
  const { data } = useScoped<(Goal & { status: GoalStatus })[]>(['goals', 'finishedWorkouts', 'activeWorkout', 'exercises'], () => repo.goalProgress());
  const show = settings.showEquivalent;
  return (
    <Screen>
      <Button title="New goal" onPress={() => router.push('/settings/goal-edit' as Href)} />
      {data && data.length === 0 ? (
        <AppText color={colors.muted}>Set a target load and reps for a lift, like Bench 100 kg × 5. Progress comes from the sets you log.</AppText>
      ) : null}
      {(data ?? []).map((g) => {
        const target = `${formatWeight(g.targetLoadTenths, g.targetUnit, g.targetUnit)} × ${g.minReps}`;
        const best = g.status.best;
        return (
          <Card key={g.id}>
            <AppText weight="700">{g.exerciseName}</AppText>
            <AppText variant="secondary" color={colors.muted}>
              Goal: {target}
              {g.deadline ? ` by ${formatDayDate(g.deadline)}` : ''}
            </AppText>
            <View
              accessible
              accessibilityRole="progressbar"
              accessibilityLabel={`${g.status.met ? 'Met' : `${g.status.percent} percent`}`}
              style={{ height: 8, borderRadius: radius.pill, backgroundColor: colors.surfaceRaised, overflow: 'hidden' }}
            >
              <View style={{ width: `${g.status.percent}%`, height: 8, backgroundColor: g.status.met ? colors.success : colors.accent }} />
            </View>
            <AppText weight="600" color={g.status.met ? colors.success : colors.text}>
              {g.status.met ? 'Goal met' : `${g.status.percent}% of the target load`}
            </AppText>
            <AppText variant="secondary">
              {best
                ? `Best set with ${g.minReps}+ reps: ${formatWeight(best.loadTenths, best.unit, best.unit)}${show && best.unit !== g.targetUnit ? ` (${formatWeight(best.loadTenths, best.unit, g.targetUnit)})` : ''} × ${best.reps} on ${formatDayDate(best.date)}`
                : `No set with ${g.minReps} or more reps yet.`}
            </AppText>
            {g.status.deadlinePassed ? (
              <AppText variant="secondary" color={colors.danger}>
                The deadline has passed. Progress keeps updating.
              </AppText>
            ) : null}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {best ? <Button title="Open workout" variant="secondary" compact onPress={() => router.push(`/history/${best.workoutId}` as Href)} /> : null}
              <Button title="Edit" variant="secondary" compact onPress={() => router.push({ pathname: '/settings/goal-edit', params: { id: g.id } } as never)} />
            </View>
          </Card>
        );
      })}
    </Screen>
  );
}
