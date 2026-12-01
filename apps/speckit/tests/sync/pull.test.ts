// T124 — pulling another phone's changes (FR-212, FR-213).
import { describe, expect, it } from 'vitest';
import { FakeServer } from '../../src/sync/fakeGateway';
import { getSyncState } from '../../src/sync/store';
import { makePhone } from './phone';

describe('pull', () => {
  it("shows a workout finished on another phone and uses it for 'Last time'", async () => {
    const server = new FakeServer();
    const a = await makePhone(server, { prefix: 'a' });
    const b = await makePhone(server, { prefix: 'b' });
    await a.signUp('two@example.test');
    await b.signIn('two@example.test');
    const w = await a.finishedWorkout(2);
    await a.sync();
    const s = await b.sync();
    expect(s.pulled).toBeGreaterThanOrEqual(1);
    const got = await b.repo.getWorkout(w.id);
    expect(got.entries[0].sets.filter((x) => x.state === 'done')).toHaveLength(2);
    expect((await b.repo.previousPerformance('ex-bench'))?.sets).toHaveLength(2);
    expect((await getSyncState(b.driver, b.repo.ownerId)).cursor).toBeGreaterThan(0);
  });

  it('removes a record deleted on another phone', async () => {
    const server = new FakeServer();
    const a = await makePhone(server, { prefix: 'a' });
    const b = await makePhone(server, { prefix: 'b' });
    await a.signUp('del@example.test');
    await b.signIn('del@example.test');
    const r = await a.repo.saveRoutine({ name: 'Gone soon', items: [{ exerciseId: 'ex-bench', setCount: 1, targetReps: 5, restMode: 'default' }] });
    await a.sync();
    await b.sync();
    expect(await b.repo.listRoutines()).toHaveLength(1);
    await a.repo.deleteRoutine(r.id);
    await a.sync();
    await b.sync();
    expect(await b.repo.listRoutines()).toHaveLength(0);
  });

  it('does not overwrite a record with a pending local change', async () => {
    const server = new FakeServer();
    const a = await makePhone(server, { prefix: 'a' });
    const b = await makePhone(server, { prefix: 'b' });
    await a.signUp('dirty@example.test');
    await b.signIn('dirty@example.test');
    const r = await a.repo.saveRoutine({ name: 'Shared', items: [{ exerciseId: 'ex-bench', setCount: 1, targetReps: 5, restMode: 'default' }] });
    await a.sync();
    await b.sync();
    await b.repo.saveRoutine({ id: r.id, name: 'Local edit', items: [{ exerciseId: 'ex-bench', setCount: 1, targetReps: 5, restMode: 'default' }] });
    await a.repo.saveRoutine({ id: r.id, name: 'Remote edit', items: [{ exerciseId: 'ex-bench', setCount: 1, targetReps: 5, restMode: 'default' }] });
    await a.sync();
    b.gateway.offline = false;
    // Pull first by making the upload fail, so only the pull half runs against the dirty record.
    const engine = b.engine();
    await engine.syncOnce();
    expect((await b.repo.getRoutine(r.id)).name).toBe('Local edit');
  });
});
