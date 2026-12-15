// T041 — Train tab (FR-001, FR-002, FR-014): start an empty workout, or resume, finish now or
// discard an unfinished one, however old it is.
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { addDays, formatDayDate, formatShortDate, todayLocal } from '../../../domain/dates';
import { RepositoryError } from '../../../data/repository';
import { useScoped, useSession } from '../../../state/session';
import { describeItem } from '../../../ui/describe';
import { SyncBadge } from '../../../ui/SyncBadge';
import { AppText, Banner, Button, Card, confirm, Group, ListRow, Screen, SectionHeader, useTextScale } from '../../../ui/kit';
import { colors, space } from '../../../ui/theme';

export default function Train() {
  const { repo } = useSession();
  // FR-032: paired buttons stack above 150 % text so their labels never wrap mid-button.
  const pairDirection = useTextScale() > 1.5 ? 'column' : 'row';
  const pairItem = pairDirection === 'row' ? { flex: 1 } : undefined;
  const { data } = useScoped(['activeWorkout', 'routines', 'settings'], async () => ({
    active: await repo.getActiveWorkout(),
    routines: await repo.listRoutines(),
    planned: await repo.scheduledRoutine(),
  }));
  const [error, setError] = useState<string | null>(null);
  const [earlier, setEarlier] = useState<string | null>(null);
  const active = data?.active ?? null;
  const today = todayLocal();

  // FR-011: an in-app day stepper that cannot pass today (research R13).
  const logEarlier = async () => {
    if (!earlier) return;
    try {
      setError(null);
      await repo.startWorkout({ date: earlier });
      setEarlier(null);
      router.push('/workout');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Not saved. Try again.');
    }
  };
  const routines = data?.routines ?? [];
  const planned = data?.planned ?? null;

  const startRoutine = async (id: string) => {
    try {
      setError(null);
      await repo.startFromRoutine(id);
      router.push('/workout');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Not saved. Try again.');
    }
  };

  const start = async () => {
    try {
      setError(null);
      await repo.startWorkout();
      router.push('/workout');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Not saved. Try again.');
    }
  };

  const finishNow = async () => {
    if (!active) return;
    try {
      const { workout, droppedEntries } = await repo.finishWorkout(active.id, { finishNow: true });
      router.push({ pathname: '/workout/summary/[id]', params: { id: workout.id, dropped: droppedEntries.join('|') } });
    } catch (e) {
      if (e instanceof RepositoryError && e.code === 'NEEDS_CONFIRMATION') {
        confirm('Finish workout?', e.message, 'Finish', async () => {
          const { workout } = await repo.finishWorkout(active.id, { finishNow: true, confirmSkips: true });
          router.push({ pathname: '/workout/summary/[id]', params: { id: workout.id } });
        }, false);
      } else setError(e instanceof Error ? e.message : 'Not saved. Try again.');
    }
  };

  const discard = () => {
    if (!active) return;
    const sets = active.entries.reduce((n, e) => n + e.sets.filter((s) => s.state === 'done').length, 0);
    confirm('Discard this workout?', `${sets} recorded ${sets === 1 ? 'set' : 'sets'} will be deleted. This cannot be undone.`, 'Discard', () =>
      repo.discardWorkout(active.id),
    );
  };

  const doneSets = active?.entries.reduce((n, e) => n + e.sets.filter((s) => s.state === 'done').length, 0) ?? 0;
  const isToday = active?.workoutDate === todayLocal();

  return (
    <Screen>
      <AppText variant="secondary" color={colors.muted}>
        {formatShortDate(todayLocal())} · everything is saved on this phone
      </AppText>
      {error ? <Banner tone="danger">{error}</Banner> : null}
      {active ? (
        <Card style={{ borderWidth: 1, borderColor: colors.accent }}>
          <AppText variant="caption" color={colors.accent} weight="700">
            UNFINISHED WORKOUT
          </AppText>
          <AppText variant="headline">{active.routineName ?? 'Workout'}</AppText>
          <SyncBadge type="workout" id={active.id} />
          <AppText variant="secondary" color={colors.muted}>
            {isToday ? 'Started today' : `Started ${formatShortDate(active.workoutDate)}`} · {doneSets} {doneSets === 1 ? 'set' : 'sets'} saved ·{' '}
            {active.entries.map((e) => e.exercise.name).slice(0, 3).join(', ') || 'no exercises yet'}
          </AppText>
          <View style={{ gap: space.sm, marginTop: space.xs }}>
            <Button title="Resume" onPress={() => router.push('/workout')} accessibilityLabel="Resume unfinished workout" />
            <View style={{ flexDirection: pairDirection, gap: space.sm }}>
              <Button title="Finish now" variant="secondary" onPress={finishNow} style={pairItem} accessibilityLabel="Finish the unfinished workout now" />
              <Button title="Discard" variant="danger" onPress={discard} style={pairItem} accessibilityLabel="Discard the unfinished workout" />
            </View>
          </View>
        </Card>
      ) : (
        <View style={{ gap: space.sm }}>
          {planned ? (
            <Card style={{ borderWidth: 1, borderColor: colors.accent }}>
              <AppText variant="caption" color={colors.accent} weight="700">
                PLANNED FOR TODAY
              </AppText>
              <AppText variant="headline">{planned.name}</AppText>
              <AppText variant="secondary" color={colors.muted}>
                {planned.items.map(describeItem).join(' · ')}
              </AppText>
              <Button title={`Start ${planned.name}`} onPress={() => startRoutine(planned.id)} accessibilityLabel={`Start today's routine, ${planned.name}`} />
            </Card>
          ) : null}
          {routines.length ? (
            <>
              <SectionHeader title="Start a routine" />
              <Group>
                {routines.map((r) => (
                  <ListRow
                    key={r.id}
                    title={r.name}
                    subtitle={r.items.map(describeItem).join(' · ')}
                    value="Start"
                    onPress={() => startRoutine(r.id)}
                    accessibilityLabel={`Start ${r.name}`}
                  />
                ))}
              </Group>
            </>
          ) : null}
          <Button title="Start empty workout" variant={routines.length ? 'secondary' : 'primary'} onPress={start} />
          {earlier ? (
            <Card>
              <AppText variant="secondary" color={colors.muted}>
                Log a workout you already did
              </AppText>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <Button title="‹" variant="secondary" compact onPress={() => setEarlier(addDays(earlier, -1))} accessibilityLabel="Previous day" />
                <AppText variant="headline" style={{ flex: 1, textAlign: 'center' }} accessibilityLabel={`Date ${formatDayDate(earlier)}`}>
                  {earlier === today ? 'Today' : formatDayDate(earlier)}
                </AppText>
                <Button
                  title="›"
                  variant="secondary"
                  compact
                  disabled={earlier >= today}
                  onPress={() => setEarlier(addDays(earlier, 1))}
                  accessibilityLabel="Next day"
                  accessibilityHint="Future dates cannot be chosen"
                />
              </View>
              <View style={{ flexDirection: pairDirection, gap: space.sm }}>
                <Button title="Cancel" variant="ghost" onPress={() => setEarlier(null)} style={pairItem} />
                <Button title={`Log ${earlier === today ? 'today' : formatShortDate(earlier)}`} onPress={logEarlier} style={pairItem} />
              </View>
            </Card>
          ) : (
            <Button title="Log an earlier workout" variant="ghost" onPress={() => setEarlier(addDays(today, -1))} />
          )}
          <AppText variant="secondary" color={colors.muted}>
            {routines.length
              ? 'Or add exercises as you go. Each set is saved the moment you check it off, even with no signal.'
              : 'Add exercises as you go. Each set is saved the moment you check it off, even with no signal. Plan routines in the Routines tab.'}
          </AppText>
        </View>
      )}
    </Screen>
  );
}
