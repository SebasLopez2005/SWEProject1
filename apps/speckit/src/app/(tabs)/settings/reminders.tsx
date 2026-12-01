// T417 — opt-in reminders and the rest-end alert (FR-509–FR-511, TR-12, TR-13).
import { useCallback, useState } from 'react';
import { Linking, Pressable, Switch, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { WEEKDAY_NAMES } from '../../../domain/reminders';
import type { Settings } from '../../../domain/types';
import { expoNotifications, requestNotificationPermission } from '../../../notifications/expoApi';
import { useSession } from '../../../state/session';
import { AppText, Banner, Button, Card, Screen, SectionHeader } from '../../../ui/kit';
import { colors, MIN_TARGET, radius, space } from '../../../ui/theme';

const DAYS = ['1', '2', '3', '4', '5', '6', '7'] as const;

function shiftTime(t: string, minutes: number): string {
  const [h, m] = t.split(':').map(Number);
  const total = (((h * 60 + m + minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function label12(t: string): string {
  const [h, m] = t.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

export default function Reminders() {
  const { repo, settings } = useSession();
  const [permission, setPermission] = useState<'granted' | 'denied' | 'undetermined' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const r = settings.reminders;

  useFocusEffect(
    useCallback(() => {
      void expoNotifications.permission().then(setPermission);
    }, []),
  );

  const save = async (patch: Partial<Settings>, needsPermission: boolean) => {
    try {
      setError(null);
      if (needsPermission) {
        const ok = await requestNotificationPermission();
        setPermission(ok ? 'granted' : 'denied');
      }
      await repo.updateSettings(patch);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Not saved.');
    }
  };

  // Chips toggle one day at a time; a second tap on a chosen day removes it.
  const toggleDay = (d: number) => {
    const days = r.weekdays.includes(d) ? r.weekdays.filter((x) => x !== d) : [...r.weekdays, d];
    void save({ reminders: { ...r, weekdays: days } }, false);
  };

  return (
    <Screen>
      {error ? <Banner tone="danger">{error}</Banner> : null}
      {permission === 'denied' ? (
        <Card>
          <AppText>Notifications are off for this app in iOS Settings, so nothing will be scheduled. Logging works the same either way.</AppText>
          <Button title="Open iOS Settings" variant="secondary" compact onPress={() => void Linking.openSettings()} />
        </Card>
      ) : null}

      <SectionHeader title="Workout reminders" />
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: MIN_TARGET }}>
          <AppText style={{ flex: 1 }}>Remind me to train</AppText>
          <Switch
            value={r.enabled}
            onValueChange={(v) => void save({ reminders: { ...r, enabled: v } }, v)}
            trackColor={{ true: colors.accent, false: colors.surfacePressed }}
            accessibilityLabel="Workout reminders"
          />
        </View>
        {r.enabled ? (
          <>
            <AppText variant="secondary" color={colors.muted}>
              Days
            </AppText>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
              {DAYS.map((d) => {
                const on = r.weekdays.includes(Number(d));
                const name = WEEKDAY_NAMES[Number(d) - 1];
                return (
                  <Pressable
                    key={d}
                    onPress={() => toggleDay(Number(d))}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={`${name}${on ? ', reminder on' : ''}`}
                    style={{ minHeight: MIN_TARGET, minWidth: MIN_TARGET, paddingHorizontal: space.md, borderRadius: radius.pill, justifyContent: 'center', alignItems: 'center', backgroundColor: on ? colors.accent : colors.surfaceRaised }}
                  >
                    <AppText variant="secondary" weight="600" color={on ? colors.onAccent : colors.muted}>
                      {name.slice(0, 3)}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Button title="−15 min" variant="secondary" compact onPress={() => void save({ reminders: { ...r, time: shiftTime(r.time, -15) } }, false)} />
              <AppText weight="600" style={{ flex: 1, textAlign: 'center' }} accessibilityLabel={`Reminder time ${label12(r.time)}`}>
                {label12(r.time)}
              </AppText>
              <Button title="+15 min" variant="secondary" compact onPress={() => void save({ reminders: { ...r, time: shiftTime(r.time, 15) } }, false)} />
            </View>
            <AppText variant="secondary" color={colors.muted}>
              {r.weekdays.length
                ? `${r.weekdays.map((d) => WEEKDAY_NAMES[d - 1]).join(', ')} at ${label12(r.time)}. Finishing a workout on one of these days skips that day's reminder.`
                : 'Choose at least one day.'}
            </AppText>
          </>
        ) : null}
      </Card>

      <SectionHeader title="Rest timer" />
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: MIN_TARGET }}>
          <AppText style={{ flex: 1 }}>Alert when rest ends</AppText>
          <Switch
            value={settings.restAlert}
            onValueChange={(v) => void save({ restAlert: v }, v)}
            trackColor={{ true: colors.accent, false: colors.surfacePressed }}
            accessibilityLabel="Alert when rest ends"
          />
        </View>
        <AppText variant="secondary" color={colors.muted}>
          A notification when the countdown reaches zero, even with the phone locked. Pausing, adding time or skipping updates it.
        </AppText>
      </Card>
    </Screen>
  );
}
