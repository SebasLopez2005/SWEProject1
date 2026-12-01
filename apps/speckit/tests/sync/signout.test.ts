// T129 — sign out safely (FR-205, FR-206).
import { describe, expect, it } from 'vitest';
import { FakeServer } from '../../src/sync/fakeGateway';
import { getProfile } from '../../src/sync/account';
import { makePhone } from './phone';

describe('sign out', () => {
  it('is blocked while changes are waiting, and discard requires the explicit flag', async () => {
    const p = await makePhone(new FakeServer());
    await p.signUp('out@example.test');
    await p.finishedWorkout();
    await expect(p.signOut()).rejects.toThrow(/not been uploaded/);
    expect((await getProfile(p.driver)).ownerKind).toBe('account');
  });

  it("returns to an empty device profile, and signing back in shows the account's data", async () => {
    const p = await makePhone(new FakeServer());
    await p.signUp('back@example.test');
    const w = await p.finishedWorkout();
    await p.sync();
    await p.signOut();
    expect(await getProfile(p.driver)).toEqual({ ownerId: 'device', ownerKind: 'device', email: null });
    expect(await p.repo.getActiveWorkout()).toBeNull();
    expect(await p.repo.previousPerformance('ex-bench')).toBeNull();
    expect((await p.repo.getSettings()).unit).toBe('kg'); // no onboarding again
    await p.signIn('back@example.test');
    expect((await p.repo.getWorkout(w.id)).id).toBe(w.id);
  });

  it('discarding removes unsynced work and the cloud version returns on the next sign-in', async () => {
    const p = await makePhone(new FakeServer());
    await p.signUp('disc@example.test');
    const kept = await p.finishedWorkout();
    await p.sync();
    const lost = await p.finishedWorkout();
    await p.signOut(true);
    await p.signIn('disc@example.test');
    await p.sync();
    expect((await p.repo.getWorkout(kept.id)).id).toBe(kept.id);
    await expect(p.repo.getWorkout(lost.id)).rejects.toThrow();
  });

  it('clears a running rest countdown', async () => {
    const p = await makePhone(new FakeServer());
    await p.signUp('rest@example.test');
    const w = await p.repo.startWorkout();
    const e = (await p.repo.addEntry(w.id, 'ex-bench')).entries[0].id;
    await p.repo.recordSet(e, null, { loadTenths: 600, unit: 'kg', reps: 5 });
    await p.repo.finishWorkout(w.id);
    await p.sync();
    await p.signOut();
    expect(await p.repo.getRestState()).toBeNull();
  });
});
