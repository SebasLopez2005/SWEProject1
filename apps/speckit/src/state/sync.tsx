// T117 — chooses the gateway, runs sync on the triggers in FR-210 and exposes account actions.
// The development test server is reachable only when __DEV__ is true (FR-220).
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import Storage from 'expo-sqlite/kv-store';
import { RepositoryError } from '../data/repository';
import { claimDeviceData, getProfile, signOutLocal, type Profile } from '../sync/account';
import { SyncEngine, type SyncSummary } from '../sync/engine';
import { FakeGateway, FakeServer } from '../sync/fakeGateway';
import type { SyncGateway } from '../sync/gateway';
import { getSyncState, listConflicts, pendingCount, type Conflict, type SyncStateRow } from '../sync/store';
import { SupabaseGateway, supabaseConfig } from '../sync/supabaseGateway';
import type { AccountUser, SyncAggregateType } from '../sync/types';
import { useSession } from './session';

const TEST_SERVER_KEY = 'dev.testServer';
const RETRY_STEPS_MS = [5_000, 15_000, 60_000];
const DEBOUNCE_MS = 2_000;

// Kept on globalThis (development only) so the test server survives fast refresh; it is still
// lost when the app reloads, as the Account screen says.
const devStore = globalThis as { __fitnessDevServer?: FakeServer; __fitnessDevGateway?: FakeGateway };
let supabase: SupabaseGateway | null = null;

function pickGateway(testServer: boolean): SyncGateway | null {
  if (__DEV__ && testServer) {
    devStore.__fitnessDevServer ??= new FakeServer();
    devStore.__fitnessDevGateway ??= new FakeGateway(devStore.__fitnessDevServer);
    return devStore.__fitnessDevGateway;
  }
  const cfg = supabaseConfig();
  if (cfg) {
    supabase ??= new SupabaseGateway(cfg);
    return supabase;
  }
  return null;
}

export type SyncView = {
  gateway: SyncGateway | null;
  profile: Profile;
  user: AccountUser | null;
  state: SyncStateRow;
  pending: number;
  conflicts: Conflict[];
  syncing: boolean;
  testServer: boolean;
  syncNow: () => Promise<SyncSummary | null>;
  signUp: (email: string, password: string) => Promise<'signed_in' | 'confirm_email'>;
  signIn: (email: string, password: string) => Promise<void>;
  /** Throws RepositoryError NEEDS_CONFIRMATION when work would be lost and discard is not set. */
  signOut: (discard?: boolean) => Promise<void>;
  keepCloud: (type: SyncAggregateType, id: string) => Promise<void>;
  keepPhone: (type: SyncAggregateType, id: string) => Promise<void>;
  setTestServer: (on: boolean) => void;
  dev: { expireSession: () => void; setOffline: (on: boolean) => void; offline: () => boolean; changeOnAnotherPhone: () => Promise<string> } | null;
};

const SyncContext = createContext<SyncView | null>(null);

export function SyncProvider({ children }: { children: ReactNode }) {
  const { driver, deps, bus, repo, reopen } = useSession();
  const [testServer, setTestServerState] = useState<boolean>(() => {
    if (!__DEV__) return false;
    try {
      return Storage.getItemSync(TEST_SERVER_KEY) === '1';
    } catch {
      return false;
    }
  });
  const gateway = useMemo(() => pickGateway(testServer), [testServer]);
  const [profile, setProfile] = useState<Profile>({ ownerId: repo.ownerId, ownerKind: repo.ownerId === 'device' ? 'device' : 'account', email: null });
  const [user, setUser] = useState<AccountUser | null>(null);
  const [state, setState] = useState<SyncStateRow>({ cursor: 0, lastSyncedAt: null, status: 'idle', lastError: null });
  const [pending, setPending] = useState(0);
  const [conflicts, setConflicts] = useState<Conflict[]>([]);
  const [syncing, setSyncing] = useState(false);
  const retryIndex = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Lets a scheduled retry call the latest syncNow without syncNow referring to itself.
  const syncRef = useRef<() => Promise<SyncSummary | null>>(async () => null);

  const engine = useMemo(
    () => (gateway && repo.ownerId !== 'device' ? new SyncEngine(driver, gateway, deps, repo.ownerId) : null),
    [gateway, driver, deps, repo],
  );

  const refresh = useCallback(async () => {
    const p = await getProfile(driver);
    setProfile(p);
    setUser(gateway ? await gateway.currentUser() : null);
    setState(await getSyncState(driver, p.ownerId));
    setPending(p.ownerKind === 'account' ? await pendingCount(driver, p.ownerId) : 0);
    setConflicts(p.ownerKind === 'account' ? await listConflicts(driver, p.ownerId) : []);
  }, [driver, gateway]);

  const schedule = useCallback((ms: number, fn: () => void) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(fn, ms);
  }, []);

  const syncNow = useCallback(async (): Promise<SyncSummary | null> => {
    if (!engine) return null;
    const signedIn = gateway ? await gateway.currentUser() : null;
    if (!signedIn || signedIn.userId !== engine.ownerId) {
      // Known account but no live session for it: needs sign-in, nothing is lost (FR-204, FR-211).
      await driver.run(
        `INSERT INTO sync_state (owner_id, status) VALUES (?, 'needs_sign_in') ON CONFLICT (owner_id) DO UPDATE SET status = 'needs_sign_in'`,
        [engine.ownerId],
      );
      await refresh();
      return null;
    }
    setSyncing(true);
    const result = await engine.syncOnce();
    setSyncing(false);
    await refresh();
    if (result.outcome === 'offline' || result.outcome === 'error') {
      // Bounded retries while active (FR-210).
      const step = RETRY_STEPS_MS[Math.min(retryIndex.current, RETRY_STEPS_MS.length - 1)];
      if (retryIndex.current < RETRY_STEPS_MS.length) {
        retryIndex.current += 1;
        schedule(step, () => void syncRef.current());
      }
    } else {
      retryIndex.current = 0;
    }
    return result;
  }, [engine, gateway, driver, refresh, schedule]);

  useEffect(() => {
    syncRef.current = syncNow;
  }, [syncNow]);

  // Triggers: on open/owner change, on foreground, and 2 s after any local data change.
  useEffect(() => {
    const first = setTimeout(() => void refresh().then(() => syncNow()), 0);
    const app = AppState.addEventListener('change', (s) => {
      if (s === 'active') {
        retryIndex.current = 0;
        void syncNow();
      }
    });
    const unsub = bus.subscribe(['activeWorkout', 'finishedWorkouts', 'routines', 'settings'], () => {
      void refresh();
      schedule(DEBOUNCE_MS, () => void syncNow());
    });
    return () => {
      clearTimeout(first);
      app.remove();
      unsub();
      if (timer.current) clearTimeout(timer.current);
    };
  }, [bus, refresh, syncNow, schedule]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      if (!gateway) throw new RepositoryError('VALIDATION', "Cloud sync isn't set up in this build.");
      const u = await gateway.signIn(email.trim(), password);
      await claimDeviceData(driver, deps, u.userId, u.email, { newAccount: false });
      await reopen();
    },
    [gateway, driver, deps, reopen],
  );

  const signUp = useCallback(
    async (email: string, password: string) => {
      if (!gateway) throw new RepositoryError('VALIDATION', "Cloud sync isn't set up in this build.");
      const r = await gateway.signUp(email.trim(), password);
      if (!('userId' in r)) return 'confirm_email' as const;
      await claimDeviceData(driver, deps, r.userId, r.email, { newAccount: true });
      await reopen();
      return 'signed_in' as const;
    },
    [gateway, driver, deps, reopen],
  );

  const signOut = useCallback(
    async (discard = false) => {
      const p = await getProfile(driver);
      if (p.ownerKind !== 'account') return;
      await signOutLocal(driver, { discard }); // throws NEEDS_CONFIRMATION with the count when work would be lost
      await gateway?.signOut();
      await reopen();
    },
    [driver, gateway, reopen],
  );

  const keepCloud = useCallback(
    async (type: SyncAggregateType, id: string) => {
      await engine?.resolveKeepCloud(type, id);
      await refresh();
      void syncNow();
    },
    [engine, refresh, syncNow],
  );
  const keepPhone = useCallback(
    async (type: SyncAggregateType, id: string) => {
      await engine?.resolveKeepPhone(type, id);
      await refresh();
      void syncNow();
    },
    [engine, refresh, syncNow],
  );

  const setTestServer = useCallback((on: boolean) => {
    if (!__DEV__) return;
    try {
      Storage.setItemSync(TEST_SERVER_KEY, on ? '1' : '0');
    } catch {
      // Preference only; the switch still works for this session.
    }
    setTestServerState(on);
  }, []);

  const dev = useMemo(() => {
    if (!__DEV__ || !testServer || !devStore.__fitnessDevGateway || !devStore.__fitnessDevServer) return null;
    const g = devStore.__fitnessDevGateway;
    const server = devStore.__fitnessDevServer;
    return {
      expireSession: () => g.expireSession(),
      setOffline: (on: boolean) => {
        g.offline = on;
      },
      offline: () => g.offline,
      /** Edits the newest routine (or workout) in the cloud as another phone would. */
      changeOnAnotherPhone: async () => {
        const owner = repo.ownerId;
        const target = [...server.records.entries()].reverse().find(([k, r]) => k.startsWith(`${owner}|routine|`) && !r.deleted)
          ?? [...server.records.entries()].reverse().find(([k, r]) => k.startsWith(`${owner}|workout|`) && !r.deleted);
        if (!target) return 'Nothing in the test server yet. Sync a routine or workout first.';
        const [key, row] = target;
        const [, type, id] = key.split('|');
        const payload =
          type === 'routine'
            ? { ...row.payload, name: `${String(row.payload.name ?? 'Routine').slice(0, 40)} (other phone)` }
            : { ...row.payload, routineName: 'Edited on another phone' };
        server.changeOnAnotherPhone(owner, type as SyncAggregateType, id, payload);
        return `Changed ${type} "${String(row.payload.name ?? row.payload.routineName ?? id)}" on the other phone.`;
      },
    };
  }, [testServer, repo.ownerId]);

  const value: SyncView = {
    gateway,
    profile,
    user,
    state,
    pending,
    conflicts,
    syncing,
    testServer,
    syncNow,
    signUp,
    signIn,
    signOut,
    keepCloud,
    keepPhone,
    setTestServer,
    dev,
  };
  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export function useSync(): SyncView {
  const v = useContext(SyncContext);
  if (!v) throw new Error('useSync must be used inside SyncProvider');
  return v;
}
