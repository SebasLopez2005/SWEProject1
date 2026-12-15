// Weekly plan: one routine per weekday, or a rest day. Synced inside the settings record, and
// read by the Train tab and the fitnesslog://start/today link (used by the home-screen widget).
import { useState } from 'react';
import { Alert } from 'react-native';
import { WEEKDAY_NAMES } from '../../../domain/reminders';
import type { Settings } from '../../../domain/types';
import { useScoped, useSession } from '../../../state/session';
import { AppText, Banner, Group, ListRow, Screen, SectionHeader } from '../../../ui/kit';
import { colors } from '../../../ui/theme';

type DayKey = keyof Settings['schedule'];
// Monday first, as in the widget and most training plans; keys stay in Expo numbering.
const ORDER: DayKey[] = ['2', '3', '4', '5', '6', '7', '1'];

export default function Schedule() {
  const { repo, settings } = useSession();
  const { data: routines } = useScoped(['routines'], () => repo.listRoutines());
  const [error, setError] = useState<string | null>(null);
  const names = new Map((routines ?? []).map((r) => [r.id, r.name]));

  const save = async (day: DayKey, routineId: string | null) => {
    const next = { ...settings.schedule };
    if (routineId) next[day] = routineId;
    else delete next[day];
    try {
      setError(null);
      await repo.updateSettings({ schedule: next });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Not saved.');
    }
  };

  const choose = (day: DayKey) => {
    const list = routines ?? [];
    Alert.alert(WEEKDAY_NAMES[Number(day) - 1], list.length ? 'Choose the routine for this day.' : 'Create a routine in the Routines tab first.', [
      ...list.map((r) => ({ text: r.name, onPress: () => void save(day, r.id) })),
      { text: 'Rest day', onPress: () => void save(day, null) },
      { text: 'Cancel', style: 'cancel' as const },
    ]);
  };

  const planned = ORDER.filter((d) => settings.schedule[d] && names.has(settings.schedule[d]!)).length;

  return (
    <Screen>
      {error ? <Banner tone="danger">{error}</Banner> : null}
      <SectionHeader title={`${planned} training ${planned === 1 ? 'day' : 'days'} a week`} />
      <Group>
        {ORDER.map((d) => {
          const id = settings.schedule[d];
          const name = id ? names.get(id) : undefined;
          return (
            <ListRow
              key={d}
              title={WEEKDAY_NAMES[Number(d) - 1]}
              value={name ?? (id && routines ? 'Routine deleted' : 'Rest')}
              onPress={() => choose(d)}
              accessibilityLabel={`${WEEKDAY_NAMES[Number(d) - 1]}: ${name ?? 'rest day'}. Change`}
            />
          );
        })}
      </Group>
      <AppText variant="secondary" color={colors.muted}>
        The Train tab and the home-screen widget show the routine planned for today. Tap a day to change it.
      </AppText>
    </Screen>
  );
}
