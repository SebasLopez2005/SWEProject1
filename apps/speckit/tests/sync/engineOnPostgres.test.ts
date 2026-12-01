// The engine against the real migration SQL (research R22): two phones, upload, pull, conflict.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startCloud, type Cloud } from '../cloud/pgliteHarness';
import { listConflicts, pendingCount } from '../../src/sync/store';
import { PgliteGateway } from './pgliteGateway';
import { makePhone } from './phone';

let cloud: Cloud;
beforeAll(async () => {
  cloud = await startCloud();
});
afterAll(() => cloud.close());

describe('engine on Postgres', () => {
  it('uploads, pulls to a second phone and keeps both versions on conflict', async () => {
    const a = await makePhone(new PgliteGateway(cloud), { uuids: true });
    const b = await makePhone(new PgliteGateway(cloud), { uuids: true });
    const ua = await a.gateway.signUp('pg@example.test', 'password1');
    if (!('userId' in ua)) throw new Error('unexpected');
    const { claimDeviceData } = await import('../../src/sync/account');
    await claimDeviceData(a.driver, a.deps, ua.userId, ua.email, { newAccount: true });
    await a.reopen();
    await b.signIn('pg@example.test');

    const w = await a.finishedWorkout(3);
    const item = { exerciseId: 'ex-bench', setCount: 2, targetReps: 8, restMode: 'default' as const };
    const r = await a.repo.saveRoutine({ name: 'Push', items: [item] });
    expect((await a.sync()).outcome).toBe('ok');
    expect(await pendingCount(a.driver, ua.userId)).toBe(0);

    await b.sync();
    expect((await b.repo.getWorkout(w.id)).entries[0].sets).toHaveLength(3);
    expect((await b.repo.getRoutine(r.id)).name).toBe('Push');

    await a.repo.saveRoutine({ id: r.id, name: 'Push A', items: [item] });
    await a.sync();
    await b.repo.saveRoutine({ id: r.id, name: 'Push B', items: [item] });
    expect((await b.sync()).conflicts).toBe(1);
    expect((await listConflicts(b.driver, ua.userId))[0].remotePayload).toMatchObject({ name: 'Push A' });
    await b.engine().resolveKeepPhone('routine', r.id);
    await b.sync();
    await a.sync();
    expect((await a.repo.getRoutine(r.id)).name).toBe('Push B');
  });
});
