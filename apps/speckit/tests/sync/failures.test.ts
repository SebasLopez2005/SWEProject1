// T119 — failure classes and exactly-once upload (SC-201, SC-202, FR-211).
import { describe, expect, it } from 'vitest';
import { FakeServer } from '../../src/sync/fakeGateway';
import { getSyncState, listConflicts, pendingCount } from '../../src/sync/store';
import { makePhone } from './phone';

describe('failures', () => {
  it('delivers 50 routines exactly once and in order with every third request failing (SC-201)', async () => {
    const server = new FakeServer();
    const p = await makePhone(server);
    const u = await p.signUp('fifty@example.test');
    await p.sync();
    for (let i = 1; i <= 50; i++) {
      await p.repo.saveRoutine({ name: `R${String(i).padStart(2, '0')}`, items: [{ exerciseId: 'ex-bench', setCount: 1, targetReps: 5, restMode: 'default' }] });
    }
    const real = server.apply.bind(server);
    let calls = 0;
    p.gateway.applyMutation = async (op) => {
      calls += 1;
      if (calls % 3 === 0) throw new (await import('../../src/sync/types')).SyncError('network', 'flaky');
      return real(u.userId, op);
    };
    for (let i = 0; i < 40 && (await pendingCount(p.driver, u.userId)) > 0; i++) await p.sync();
    expect(await pendingCount(p.driver, u.userId)).toBe(0);
    const routineChanges = server.changes.filter((c) => c.aggregateType === 'routine');
    expect(routineChanges).toHaveLength(50);
    expect(routineChanges.map((c) => c.payload?.name)).toEqual(Array.from({ length: 50 }, (_, i) => `R${String(i + 1).padStart(2, '0')}`));
  });

  it('turns a lost acknowledgement retried 3 times into one cloud write, even with newer local changes (SC-202)', async () => {
    const server = new FakeServer();
    const p = await makePhone(server);
    await p.signUp('lost@example.test');
    await p.sync();
    const r = await p.repo.saveRoutine({ name: 'Upper', items: [{ exerciseId: 'ex-bench', setCount: 1, targetReps: 5, restMode: 'default' }] });
    p.gateway.loseNextAck = 3;
    for (let i = 0; i < 3; i++) expect((await p.sync()).outcome).toBe('offline');
    await p.repo.saveRoutine({ id: r.id, name: 'Upper v2', items: [{ exerciseId: 'ex-bench', setCount: 2, targetReps: 5, restMode: 'default' }] });
    const s = await p.sync();
    expect(s.outcome).toBe('ok');
    expect(await listConflicts(p.driver, p.repo.ownerId)).toEqual([]);
    const changes = server.changes.filter((c) => c.aggregateId === r.id);
    expect(changes.map((c) => [c.revision, c.payload?.name])).toEqual([
      [1, 'Upper'],
      [2, 'Upper v2'],
    ]);
  });

  it('pauses on expired credentials without deleting anything (FR-211)', async () => {
    const p = await makePhone(new FakeServer());
    const u = await p.signUp('expired@example.test');
    await p.sync();
    await p.finishedWorkout();
    p.gateway.expireSession();
    expect((await p.sync()).outcome).toBe('needs_sign_in');
    expect((await getSyncState(p.driver, u.userId)).status).toBe('needs_sign_in');
    expect(await pendingCount(p.driver, u.userId)).toBe(1);
  });

  it('marks only the rejected record and keeps uploading others (FR-211)', async () => {
    const server = new FakeServer();
    const p = await makePhone(server);
    const u = await p.signUp('reject@example.test');
    await p.sync();
    const w = await p.finishedWorkout();
    // A future date can't be entered in the app; corrupt the queued snapshot to make the cloud refuse it.
    await p.driver.run('UPDATE outbox SET payload = json_set(payload, \'$.workoutDate\', \'2999-01-01\') WHERE aggregate_id = ?', [w.id]);
    await p.repo.saveRoutine({ name: 'Fine', items: [{ exerciseId: 'ex-bench', setCount: 1, targetReps: 5, restMode: 'default' }] });
    const s = await p.sync();
    expect(s.rejected).toBe(1);
    expect(s.uploaded).toBe(1);
    const [c] = await listConflicts(p.driver, u.userId);
    expect(c).toMatchObject({ aggregateId: w.id, kind: 'rejected' });
    expect(c.reason).toMatch(/future/);
  });
});
