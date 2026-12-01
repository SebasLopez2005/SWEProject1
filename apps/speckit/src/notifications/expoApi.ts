// T416 — the expo-notifications implementation of NotificationsApi (research R41, R42).
import * as Notifications from 'expo-notifications';
import type { NotificationsApi } from './scheduler';

export const expoNotifications: NotificationsApi = {
  async permission() {
    const p = await Notifications.getPermissionsAsync();
    return p.granted ? 'granted' : p.canAskAgain ? 'undetermined' : 'denied';
  },
  async schedule(content, trigger) {
    const t =
      trigger.type === 'weekly'
        ? { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: trigger.weekday, hour: trigger.hour, minute: trigger.minute }
        : trigger.type === 'date'
          ? { type: Notifications.SchedulableTriggerInputTypes.DATE, date: trigger.date }
          : { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: trigger.seconds };
    return Notifications.scheduleNotificationAsync({ content: { ...content, sound: true }, trigger: t as Notifications.NotificationTriggerInput });
  },
  async cancel(id) {
    await Notifications.cancelScheduledNotificationAsync(id);
  },
};

/** Asks once; returns whether alerts are allowed. Never required for logging (FR-511). */
export async function requestNotificationPermission(): Promise<boolean> {
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  if (!cur.canAskAgain) return false;
  const next = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true } });
  return next.granted;
}
