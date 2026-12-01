// T416 — the only owner of OS notification requests (TR-12, TR-13 alert; research R41, R42).
// Every change cancels the ids this device stored before scheduling, so requests are replaced
// and never duplicated (SC-504). Ids live in device_state and are never synced.
import type { SqlDriver } from '../data/driver';
import { expoWeekday, parseTime, reminderMessage } from '../domain/reminders';
import { remainingMs, type RestState } from '../domain/rest';
import type { Settings } from '../domain/types';

export type Trigger =
  | { type: 'weekly'; weekday: number; hour: number; minute: number }
  | { type: 'date'; date: number }
  | { type: 'timeInterval'; seconds: number };

export type NotificationsApi = {
  permission(): Promise<'granted' | 'denied' | 'undetermined'>;
  schedule(content: { title: string; body: string; data: Record<string, string> }, trigger: Trigger): Promise<string>;
  cancel(id: string): Promise<void>;
};

type Ids = { reminders?: Record<string, string>; rest?: string };

async function readIds(db: SqlDriver): Promise<Ids> {
  const r = await db.get<{ notification_ids: string }>('SELECT notification_ids FROM device_state WHERE id = 1');
  try {
    return JSON.parse(r?.notification_ids ?? '{}') as Ids;
  } catch {
    return {};
  }
}

async function writeIds(db: SqlDriver, ids: Ids) {
  await db.run('UPDATE device_state SET notification_ids = ? WHERE id = 1', [JSON.stringify(ids)]);
}

/**
 * Replaces every reminder request. When the lifter already finished a workout today and today
 * is a reminder day whose time has not passed, today's request is moved to the same time next
 * week instead (FR-509: completing a workout cancels that day's reminder).
 */
export async function syncReminders(
  db: SqlDriver,
  api: NotificationsApi,
  settings: Pick<Settings, 'reminders'>,
  ctx: { today: string; nowMs: number; finishedToday: boolean },
): Promise<number> {
  const ids = await readIds(db);
  for (const id of Object.values(ids.reminders ?? {})) await api.cancel(id);
  ids.reminders = {};
  const r = settings.reminders;
  if (r.enabled && r.weekdays.length && (await api.permission()) === 'granted') {
    const { hour, minute } = parseTime(r.time);
    const todayDay = expoWeekday(ctx.today);
    for (const day of r.weekdays) {
      const content = { title: 'Workout reminder', body: reminderMessage(day), data: { url: '/train' } };
      const local = new Date(ctx.nowMs);
      const timeToday = new Date(local.getFullYear(), local.getMonth(), local.getDate(), hour, minute).getTime();
      if (day === todayDay && ctx.finishedToday && timeToday > ctx.nowMs) {
        ids.reminders[String(day)] = await api.schedule(content, { type: 'date', date: timeToday + 7 * 24 * 3600 * 1000 });
      } else {
        ids.reminders[String(day)] = await api.schedule(content, { type: 'weekly', weekday: day, hour, minute });
      }
    }
  }
  await writeIds(db, ids);
  return Object.keys(ids.reminders).length;
}

/** Replaces or cancels the rest-end alert for the current countdown (FR-510). */
export async function syncRestAlert(db: SqlDriver, api: NotificationsApi, enabled: boolean, rest: RestState | null, nowMs: number): Promise<boolean> {
  const ids = await readIds(db);
  if (ids.rest) await api.cancel(ids.rest);
  delete ids.rest;
  const running = rest && rest.deadlineAt != null && remainingMs(rest, nowMs) > 0;
  if (enabled && running && (await api.permission()) === 'granted') {
    const seconds = Math.max(1, Math.round(remainingMs(rest, nowMs) / 1000));
    ids.rest = await api.schedule({ title: 'Rest is over', body: 'Time for your next set.', data: { url: '/workout' } }, { type: 'timeInterval', seconds });
  }
  await writeIds(db, ids);
  return !!ids.rest;
}
