// T314 — monthly report (FR-409, TR-08, research R34).
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { formatDayDate, todayLocal } from '../../../domain/dates';
import { monthReport, previousMonth, type MonthStats, type PWorkout } from '../../../domain/progress';
import type { Unit } from '../../../domain/types';
import { formatWeight } from '../../../domain/units';
import { useScoped, useSession } from '../../../state/session';
import { AppText, Button, Card, Screen, SectionHeader } from '../../../ui/kit';
import { fmtNumber } from '../../../ui/progressFormat';
import { colors, space } from '../../../ui/theme';

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthName = (m: string) => `${MONTH_NAMES[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
const nextMonth = (m: string) => {
  const [y, mo] = m.split('-').map(Number);
  return mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, '0')}`;
};

function change(cur: number, prev: number, unit = ''): string {
  const u = unit ? ` ${unit}` : '';
  if (prev === 0) return cur === 0 ? 'no change' : `+${fmtNumber(cur)}${u} (none the month before)`;
  const pct = Math.round(((cur - prev) / prev) * 100);
  return `${pct >= 0 ? '+' : ''}${pct}% (${fmtNumber(prev)}${u} before)`;
}

export default function MonthlyReport() {
  const { repo, settings } = useSession();
  const unit: Unit = settings.unit ?? 'kg';
  const today = todayLocal();
  const thisMonth = today.slice(0, 7);
  const [month, setMonth] = useState(thisMonth);

  // Milestones compare with every earlier best, so the query starts at the beginning of history.
  const { data } = useScoped<PWorkout[]>(['finishedWorkouts', 'exercises'], () => repo.progressWorkouts(null, `${month}-31`), [month]);
  const report = useMemo(() => (data ? monthReport(data, month, today, unit) : null), [data, month, today, unit]);
  const prevName = monthName(previousMonth(month));

  const row = (label: string, cur: MonthStats, key: keyof MonthStats, u = '') => (
    <View
      key={label}
      accessible
      accessibilityLabel={`${label}: ${fmtNumber(cur[key])}${u ? ` ${u}` : ''}. Compared with ${prevName}: ${change(report!.compareCurrent[key], report!.comparePrevious[key], u)}`}
      style={{ gap: 2, paddingVertical: space.xs, borderTopWidth: key === 'sessions' ? 0 : 1, borderTopColor: colors.separator }}
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: space.sm }}>
        <AppText>{label}</AppText>
        <AppText weight="700" tabular>
          {fmtNumber(cur[key])}
          {u ? ` ${u}` : ''}
        </AppText>
      </View>
      <AppText variant="secondary" color={colors.muted}>
        vs {prevName}: {change(report!.compareCurrent[key], report!.comparePrevious[key], u)}
      </AppText>
    </View>
  );

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Button title="‹" variant="secondary" compact onPress={() => setMonth(previousMonth(month))} accessibilityLabel="Previous month" />
        <AppText variant="headline" style={{ flex: 1, textAlign: 'center' }}>
          {monthName(month)}
        </AppText>
        <Button title="›" variant="secondary" compact disabled={month >= thisMonth} onPress={() => setMonth(nextMonth(month))} accessibilityLabel="Next month" />
      </View>

      {report ? (
        <>
          <AppText variant="secondary" color={colors.muted}>
            {report.inProgress
              ? `In progress: ${report.days} ${report.days === 1 ? 'day' : 'days'} so far, compared with the first ${report.days === 1 ? 'day' : `${report.days} days`} of ${prevName}.`
              : report.days < Number(new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate())
                ? `Complete month. The comparison uses the first ${report.days} days of each month, the length of ${prevName}.`
                : `Complete month, compared with ${prevName}.`}
          </AppText>
          {report.current.sessions === 0 ? (
            <Card>
              <AppText color={colors.muted}>No finished workouts in {monthName(month)}{report.inProgress ? ' yet' : ''}.</AppText>
            </Card>
          ) : (
            <Card>
              {row('Sessions', report.current, 'sessions')}
              {row('Working sets', report.current, 'sets')}
              {row('Weighted volume', report.current, 'volume', unit)}
            </Card>
          )}

          <SectionHeader title="New bests" />
          {report.milestones.length ? (
            <Card>
              {report.milestones.map((m) => (
                <View key={m.exerciseName} accessible style={{ gap: 2 }}>
                  <AppText weight="600">{m.exerciseName}</AppText>
                  <AppText variant="secondary" color={colors.muted}>
                    {formatWeight(m.loadTenths, m.unit, m.unit)} × {m.reps} on {formatDayDate(m.date)}, heavier than any earlier set
                  </AppText>
                </View>
              ))}
            </Card>
          ) : (
            <AppText color={colors.muted}>No new heaviest sets this month.</AppText>
          )}
        </>
      ) : null}
    </Screen>
  );
}
