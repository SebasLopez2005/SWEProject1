// T120 — the derived status of one record (FR-216, data-model.md).
import { describe, expect, it } from 'vitest';
import { FakeServer } from '../../src/sync/fakeGateway';
import { recordStatus } from '../../src/sync/store';
import { makePhone } from './phone';

describe('record status', () => {
  it('moves from device to waiting to uploaded, needs sign-in and needs attention', async () => {
    const server = new FakeServer();
    const p = await makePhone(server);
    const w = await p.finishedWorkout();
    expect(await recordStatus(p.driver, 'device', 'workout', w.id)).toBe('device');
    const u = await p.signUp('status@example.test');
    expect(await recordStatus(p.driver, u.userId, 'workout', w.id)).toBe('waiting');
    await p.sync();
    expect(await recordStatus(p.driver, u.userId, 'workout', w.id)).toBe('uploaded');
    const w2 = await p.finishedWorkout();
    p.gateway.expireSession();
    await p.sync();
    expect(await recordStatus(p.driver, u.userId, 'workout', w2.id)).toBe('needs_sign_in');
    await p.signIn('status@example.test');
    server.changeOnAnotherPhone(u.userId, 'workout', w.id, { workoutDate: '2026-11-30', state: 'finished', entries: [] });
    // Editing a finished workout comes in P3; simulate a local change with a queued snapshot.
    await p.driver.run("INSERT INTO outbox (operation_id, local_seq, owner_id, aggregate_type, aggregate_id, base_revision, schema_version, timezone, payload, created_at) VALUES ('x1', 9999, ?, 'workout', ?, 0, 1, 'UTC', '{\"workoutDate\":\"2026-11-30\",\"state\":\"finished\",\"entries\":[]}', 1)", [u.userId, w.id]);
    await p.sync();
    expect(await recordStatus(p.driver, u.userId, 'workout', w.id)).toBe('attention');
  });
});
