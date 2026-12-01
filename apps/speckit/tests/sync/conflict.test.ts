// T125 — conflicts keep both versions until the lifter chooses (FR-214, FR-215, SC-204).
import { describe, expect, it } from 'vitest';
import { FakeServer } from '../../src/sync/fakeGateway';
import { listConflicts, pendingCount } from '../../src/sync/store';
import { makePhone } from './phone';

async function twoPhones(email: string) {
  const server = new FakeServer();
  const a = await makePhone(server, { prefix: 'a' });
  const b = await makePhone(server, { prefix: 'b' });
  await a.signUp(email);
  await b.signIn(email);
  return { server, a, b };
}

const item = { exerciseId: 'ex-bench', setCount: 1, targetReps: 5, restMode: 'default' as const };

describe('conflicts', () => {
  it('keeps both routine versions; keep cloud makes both phones equal', async () => {
    const { a, b } = await twoPhones('c1@example.test');
    const r = await a.repo.saveRoutine({ name: 'Base', items: [item] });
    await a.sync();
    await b.sync();
    await a.repo.saveRoutine({ id: r.id, name: 'From A', items: [item] });
    await a.sync();
    await b.repo.saveRoutine({ id: r.id, name: 'From B', items: [{ ...item, setCount: 4 }] });
    const s = await b.sync();
    expect(s.conflicts).toBe(1);
    const [c] = await listConflicts(b.driver, b.repo.ownerId);
    expect(c).toMatchObject({ aggregateType: 'routine', kind: 'revision', remotePayload: expect.objectContaining({ name: 'From A' }) });
    expect((await b.repo.getRoutine(r.id)).name).toBe('From B'); // both kept
    await b.engine().resolveKeepCloud('routine', r.id);
    await b.sync();
    await a.sync();
    expect((await b.repo.getRoutine(r.id)).name).toBe('From A');
    expect((await a.repo.getRoutine(r.id)).name).toBe('From A');
    expect(await pendingCount(b.driver, b.repo.ownerId)).toBe(0);
  });

  it("keep this phone's for a routine overwrites the cloud and reaches the other phone", async () => {
    const { a, b } = await twoPhones('c2@example.test');
    const r = await a.repo.saveRoutine({ name: 'Base', items: [item] });
    await a.sync();
    await b.sync();
    await a.repo.saveRoutine({ id: r.id, name: 'From A', items: [item] });
    await a.sync();
    await b.repo.saveRoutine({ id: r.id, name: 'From B', items: [item] });
    await b.sync();
    await b.engine().resolveKeepPhone('routine', r.id);
    expect((await b.sync()).uploaded).toBe(1);
    await a.sync();
    expect((await a.repo.getRoutine(r.id)).name).toBe('From B');
  });

  it("keep this phone's for a workout saves a copy and leaves the cloud copy intact", async () => {
    const { server, a, b } = await twoPhones('c3@example.test');
    const w = await a.finishedWorkout(1);
    await a.sync();
    await b.sync();
    server.changeOnAnotherPhone(a.repo.ownerId, 'workout', w.id, { ...((server.records.get(`${a.repo.ownerId}|workout|${w.id}`)?.payload) ?? {}), routineName: 'Edited elsewhere' });
    // A local edit on B: queue a fresh snapshot (finished-workout editing arrives in P3).
    await b.driver.run(
      "INSERT INTO outbox (operation_id, local_seq, owner_id, aggregate_type, aggregate_id, base_revision, schema_version, timezone, payload, created_at) SELECT 'local-edit', 9999, owner_id, 'workout', id, 0, 1, 'UTC', ?, 1 FROM workout WHERE id = ?",
      [JSON.stringify({ workoutDate: w.workoutDate, state: 'finished', routineName: 'Edited here', entries: [] }), w.id],
    );
    expect((await b.sync()).conflicts).toBe(1);
    await b.engine().resolveKeepPhone('workout', w.id);
    await b.sync();
    await a.sync();
    const ids = (await a.driver.all<{ id: string }>("SELECT id FROM workout WHERE state = 'finished'")).map((x) => x.id);
    expect(ids).toHaveLength(2);
    expect(ids).toContain(w.id);
    expect((await a.repo.getWorkout(w.id)).routineName).toBe('Edited elsewhere');
  });

  it('settings conflicts resolve the same way', async () => {
    const { a, b } = await twoPhones('c4@example.test');
    await a.sync();
    await b.sync();
    await a.repo.updateSettings({ unit: 'lb' });
    await a.sync();
    await b.repo.updateSettings({ textScale: 150 });
    expect((await b.sync()).conflicts).toBe(1);
    await b.engine().resolveKeepCloud('settings', b.repo.ownerId);
    expect((await b.repo.getSettings()).unit).toBe('lb');
  });

  it('an unresolved record blocks only itself (FR-215)', async () => {
    const { a, b } = await twoPhones('c5@example.test');
    const r = await a.repo.saveRoutine({ name: 'Base', items: [item] });
    await a.sync();
    await b.sync();
    await a.repo.saveRoutine({ id: r.id, name: 'From A', items: [item] });
    await a.sync();
    await b.repo.saveRoutine({ id: r.id, name: 'From B', items: [item] });
    await b.sync();
    await b.repo.saveRoutine({ id: r.id, name: 'From B again', items: [item] });
    await b.finishedWorkout(1);
    const s = await b.sync();
    expect(s.uploaded).toBe(1);
    expect(await listConflicts(b.driver, b.repo.ownerId)).toHaveLength(1);
  });
});
