// T416 — keeps OS requests in step with settings, rest and finished workouts, and opens the
// route a tapped notification names (FR-509, FR-510).
import * as Notifications from 'expo-notifications';
import { router, type Href } from 'expo-router';
import { useEffect, type ReactNode } from 'react';
import { todayLocal } from '../domain/dates';
import { expoNotifications } from '../notifications/expoApi';
import { syncReminders, syncRestAlert } from '../notifications/scheduler';
import { useSession } from './session';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { repo, driver, bus } = useSession();

  useEffect(() => {
    let running = Promise.resolve();
    const update = (what: { reminders: boolean; rest: boolean }) => {
      // Serialised so two quick changes never interleave cancel and schedule.
      running = running
        .then(async () => {
          const settings = await repo.getSettings();
          const now = Date.now();
          const today = todayLocal();
          if (what.reminders) {
            const finished = await driver.get<{ n: number }>("SELECT COUNT(*) AS n FROM workout WHERE owner_id = ? AND state = 'finished' AND workout_date = ?", [repo.ownerId, today]);
            await syncReminders(driver, expoNotifications, settings, { today, nowMs: now, finishedToday: (finished?.n ?? 0) > 0 });
          }
          if (what.rest) await syncRestAlert(driver, expoNotifications, settings.restAlert, await repo.getRestState(), now);
        })
        .catch(() => undefined);
    };
    update({ reminders: true, rest: true });
    const unsub = bus.subscribe(['settings', 'rest', 'finishedWorkouts', 'activeWorkout'], (scopes) =>
      update({ reminders: scopes.has('settings') || scopes.has('finishedWorkouts'), rest: scopes.has('rest') || scopes.has('settings') || scopes.has('activeWorkout') }),
    );
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      const url = r.notification.request.content.data?.url;
      if (typeof url === 'string') router.push(url as Href);
    });
    return () => {
      unsub();
      sub.remove();
    };
  }, [repo, driver, bus]);

  return children;
}
