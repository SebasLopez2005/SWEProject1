// T415 — reminder and rest-alert requests are replaced, never duplicated (SC-504).
import { describe, expect, it } from 'vitest';
import { syncReminders, syncRestAlert, type NotificationsApi, type Trigger } from '../../src/notifications/scheduler';
import { openRepo } from '../helpers';

function fakeApi(permission: 'granted' | 'denied' = 'granted') {
  const pending = new Map<string, Trigger>();
  let n = 0;
  const api: NotificationsApi = {
    permission: async () => permission,
    schedule: async (_c, t) => {
      const id = `n${++n}`;
      pending.set(id, t);
      return id;
    },
    cancel: async (id) => void pending.delete(id),
  };
  return { api, pending };
}

// Tuesday 2026-12-01 at 09:00 local.
const now = new Date(2026, 11, 1, 9, 0).getTime();
const ctx = { today: '2026-12-01', nowMs: now, finishedToday: false };

describe('reminders', () => {
  it('schedules one weekly request per day and replaces them on change', async () => {
    const { driver } = await openRepo();
    const { api, pending } = fakeApi();
    await syncReminders(driver, api, { reminders: { enabled: true, weekdays: [2, 5], time: '18:00' } }, ctx);
    expect([...pending.values()]).toEqual([
      { type: 'weekly', weekday: 2, hour: 18, minute: 0 },
      { type: 'weekly', weekday: 5, hour: 18, minute: 0 },
    ]);
    await syncReminders(driver, api, { reminders: { enabled: true, weekdays: [3], time: '07:30' } }, ctx);
    expect([...pending.values()]).toEqual([{ type: 'weekly', weekday: 3, hour: 7, minute: 30 }]);
    await syncReminders(driver, api, { reminders: { enabled: false, weekdays: [3], time: '07:30' } }, ctx);
    expect(pending.size).toBe(0);
  });

  it("finishing a workout on a reminder day moves today's reminder to next week", async () => {
    const { driver } = await openRepo();
    const { api, pending } = fakeApi();
    await syncReminders(driver, api, { reminders: { enabled: true, weekdays: [3], time: '18:00' } }, { ...ctx, finishedToday: true }); // Tuesday = 3
    expect([...pending.values()]).toEqual([{ type: 'date', date: new Date(2026, 11, 8, 18, 0).getTime() }]);
  });

  it('schedules nothing without permission, and logging is unaffected', async () => {
    const { driver } = await openRepo();
    const { api, pending } = fakeApi('denied');
    expect(await syncReminders(driver, api, { reminders: { enabled: true, weekdays: [2], time: '18:00' } }, ctx)).toBe(0);
    expect(pending.size).toBe(0);
  });
});

describe('rest alert', () => {
  it('one request per countdown, replaced on change, removed when rest stops', async () => {
    const { driver } = await openRepo();
    const { api, pending } = fakeApi();
    await syncRestAlert(driver, api, true, { setId: 's', deadlineAt: now + 90_000, remainingMs: null }, now);
    expect([...pending.values()]).toEqual([{ type: 'timeInterval', seconds: 90 }]);
    await syncRestAlert(driver, api, true, { setId: 's', deadlineAt: now + 120_000, remainingMs: null }, now);
    expect([...pending.values()]).toEqual([{ type: 'timeInterval', seconds: 120 }]);
    await syncRestAlert(driver, api, true, { setId: 's', deadlineAt: null, remainingMs: 60_000 }, now); // paused
    expect(pending.size).toBe(0);
    await syncRestAlert(driver, api, true, { setId: 's', deadlineAt: now + 30_000, remainingMs: null }, now);
    await syncRestAlert(driver, api, false, { setId: 's', deadlineAt: now + 30_000, remainingMs: null }, now);
    expect(pending.size).toBe(0);
  });
});
