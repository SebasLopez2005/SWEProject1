// T112 — upload after sign-up, coalesced per record (FR-207, research R19, SC-205).
import { describe, expect, it } from 'vitest';
import { FakeServer } from '../../src/sync/fakeGateway';
import { pendingCount } from '../../src/sync/store';
import { makePhone } from './phone';

describe('push', () => {
  it('uploads device workouts after sign-up, one snapshot per record, and empties the queue', async () => {
    const server = new FakeServer();
    const p = await makePhone(server);
    await p.finishedWorkout(3);
    await p.finishedWorkout(2);
    const u = await p.signUp('push@example.test');
    const before = await p.count('SELECT COUNT(*) AS n FROM outbox');
    expect(before).toBeGreaterThan(5);
    const s = await p.sync();
    expect(s.outcome).toBe('ok');
    expect(s.uploaded).toBe(3); // two workouts + settings
    expect(await pendingCount(p.driver, u.userId)).toBe(0);
    const cloudWorkouts = [...server.records.entries()].filter(([k, r]) => k.startsWith(`${u.userId}|workout|`) && !r.deleted);
    expect(cloudWorkouts).toHaveLength(2);
    expect(cloudWorkouts.every(([, r]) => r.payload.state === 'finished')).toBe(true);
  });

  it('does not upload while the phone has no account', async () => {
    const server = new FakeServer();
    const p = await makePhone(server);
    await p.finishedWorkout();
    expect((await p.sync()).outcome).toBe('skipped');
    expect(server.records.size).toBe(0);
  });

  it('drops a workout that was created and discarded before it ever uploaded', async () => {
    const server = new FakeServer();
    const p = await makePhone(server);
    await p.signUp('discard@example.test');
    await p.sync();
    const w = await p.repo.startWorkout();
    await p.repo.discardWorkout(w.id);
    const s = await p.sync();
    expect(s.uploaded).toBe(0);
    expect([...server.records.keys()].some((k) => k.endsWith(w.id))).toBe(false);
  });
});
