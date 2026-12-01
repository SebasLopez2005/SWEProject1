// T111 — claiming device data on first sign-in (FR-203, SC-205).
import { describe, expect, it } from 'vitest';
import { FakeServer } from '../../src/sync/fakeGateway';
import { claimDeviceData, getProfile } from '../../src/sync/account';
import { makePhone } from './phone';

describe('claim device data', () => {
  it('moves workouts, routines, settings and pending changes to the account exactly once', async () => {
    const p = await makePhone(new FakeServer());
    await p.finishedWorkout();
    await p.finishedWorkout();
    await p.repo.saveRoutine({ name: 'Upper A', items: [{ exerciseId: 'ex-bench', setCount: 3, targetReps: 10, restMode: 'default' }] });
    const pendingBefore = await p.count("SELECT COUNT(*) AS n FROM outbox WHERE owner_id = 'device'");
    const u = await p.signUp('lifter@example.test');
    expect(await getProfile(p.driver)).toEqual({ ownerId: u.userId, ownerKind: 'account', email: 'lifter@example.test' });
    expect(await p.count("SELECT COUNT(*) AS n FROM workout WHERE owner_id = 'device'")).toBe(0);
    expect(await p.count('SELECT COUNT(*) AS n FROM workout WHERE owner_id = ?', [u.userId])).toBe(2);
    expect(await p.count('SELECT COUNT(*) AS n FROM routine WHERE owner_id = ?', [u.userId])).toBe(1);
    expect(await p.count('SELECT COUNT(*) AS n FROM outbox WHERE owner_id = ?', [u.userId])).toBe(pendingBefore);
    expect(await p.count("SELECT COUNT(*) AS n FROM outbox WHERE aggregate_type = 'settings' AND aggregate_id = ?", [u.userId])).toBeGreaterThan(0);
    expect((await p.repo.getSettings()).unit).toBe('kg');
    // A second claim for the same account changes nothing.
    await claimDeviceData(p.driver, p.deps, u.userId, u.email);
    expect(await p.count('SELECT COUNT(*) AS n FROM workout WHERE owner_id = ?', [u.userId])).toBe(2);
  });

  it('keeps local sequence order and clears device state', async () => {
    const p = await makePhone(new FakeServer());
    await p.finishedWorkout(1);
    const u = await p.signUp('order@example.test');
    const seqs = (await p.driver.all<{ local_seq: number }>('SELECT local_seq FROM outbox WHERE owner_id = ? ORDER BY local_seq', [u.userId])).map((r) => r.local_seq);
    expect(seqs).toEqual([...seqs].sort((a, b) => a - b));
    expect(await p.driver.get('SELECT rest_set_id, undo_snapshot FROM device_state')).toEqual({ rest_set_id: null, undo_snapshot: null });
  });
});
