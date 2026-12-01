// A simulated phone for sync tests: its own SQLite database, clock, ids and gateway connection.
import { randomUUID } from 'node:crypto';
import { Repository } from '../../src/data/repository';
import { claimDeviceData, signOutLocal } from '../../src/sync/account';
import { SyncEngine } from '../../src/sync/engine';
import { FakeGateway, FakeServer } from '../../src/sync/fakeGateway';
import type { SyncGateway } from '../../src/sync/gateway';
import { createNodeDriver } from '../nodeDriver';
import { CATALOG, makeClock, makeDeps } from '../helpers';

export async function makePhone(server: FakeServer | SyncGateway, opts: { uuids?: boolean; prefix?: string } = {}) {
  const clock = makeClock();
  const driver = createNodeDriver(':memory:');
  const base = makeDeps(clock, opts.prefix ?? 'p');
  const deps = opts.uuids ? { ...base, uuid: () => randomUUID() } : base;
  const gateway = server instanceof FakeServer ? new FakeGateway(server) : server;
  if (server instanceof FakeServer) server.now = () => clock.now;
  let repo = await Repository.open(driver, deps, CATALOG);
  await repo.updateSettings({ unit: 'kg' });
  const phone = {
    driver,
    clock,
    deps,
    gateway: gateway as FakeGateway,
    get repo() {
      return repo;
    },
    async reopen() {
      repo = await Repository.open(driver, deps, CATALOG);
    },
    engine() {
      return new SyncEngine(driver, gateway, deps, repo.ownerId);
    },
    sync() {
      return phone.engine().syncOnce();
    },
    async signUp(email: string) {
      const u = await gateway.signUp(email, 'password1');
      if (!('userId' in u)) throw new Error('needs confirmation');
      await claimDeviceData(driver, deps, u.userId, u.email, { newAccount: true });
      await phone.reopen();
      return u;
    },
    async signIn(email: string) {
      const u = await gateway.signIn(email, 'password1');
      await claimDeviceData(driver, deps, u.userId, u.email);
      await phone.reopen();
      return u;
    },
    async signOut(discard = false) {
      await signOutLocal(driver, { discard });
      await gateway.signOut();
      await phone.reopen();
    },
    async finishedWorkout(sets = 2) {
      const w = await repo.startWorkout();
      const e = (await repo.addEntry(w.id, 'ex-bench')).entries[0].id;
      for (let i = 0; i < sets; i++) await repo.recordSet(e, null, { loadTenths: 600, unit: 'kg', reps: 8 });
      clock.advance(60_000);
      return (await repo.finishWorkout(w.id)).workout;
    },
    async count(sql: string, params: unknown[] = []) {
      return (await driver.get<{ n: number }>(sql, params as never))?.n ?? 0;
    },
  };
  return phone;
}
