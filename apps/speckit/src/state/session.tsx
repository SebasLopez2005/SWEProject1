// T024 — session provider: opens the database, seeds the catalog on first launch, exposes the
// repository and settings, and `useScoped`, which reloads a screen's data only for the change
// scopes it reads and only while the screen is focused (FR-033, research R9).
import * as Crypto from 'expo-crypto';
import { useFocusEffect } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import catalogFile from '../../assets/catalog/exercises.json';
import type { CatalogFile } from '../data/catalog';
import { openExpoDriver } from '../data/expoDriver';
import { Repository } from '../data/repository';
import type { Settings } from '../domain/types';
import { createChangeBus, type ChangeBus, type ChangeScope } from './changes';

type SessionValue = { repo: Repository; settings: Settings; bus: ChangeBus };

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const [value, setValue] = useState<SessionValue | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const bus = createChangeBus();
      const driver = await openExpoDriver();
      const repo = await Repository.open(
        driver,
        {
          now: () => Date.now(),
          uuid: () => Crypto.randomUUID(),
          timezone: () => Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC',
          emit: (scopes) => bus.emit(scopes),
        },
        catalogFile as CatalogFile,
      );
      const settings = await repo.getSettings();
      if (cancelled) return;
      setValue({ repo, settings, bus });
      bus.subscribe(['settings'], () => {
        repo.getSettings().then((s) => setValue((v) => (v ? { ...v, settings: s } : v)));
      });
    })().catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) throw new Error(`Could not open the on-device database: ${error}`);
  if (!value) return <>{fallback}</>;
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const v = useContext(SessionContext);
  if (!v) throw new Error('useSession must be used inside SessionProvider');
  return v;
}

/**
 * Loads data and reloads it when one of `scopes` changes. While the screen is not focused a
 * change only marks it stale; it reloads when focused again (UI-05).
 */
export function useScoped<T>(scopes: readonly ChangeScope[], loader: () => Promise<T>, deps: readonly unknown[] = []) {
  const { bus } = useSession();
  const [data, setData] = useState<T | null>(null);
  const focused = useRef(false);
  const stale = useRef(true);
  const loaderRef = useRef(loader);
  // Keep the latest loader without re-subscribing; updated after render, never during it.
  useEffect(() => {
    loaderRef.current = loader;
  });

  const reload = useCallback(async () => {
    stale.current = false;
    const next = await loaderRef.current();
    setData(next);
    return next;
  }, []);

  useEffect(() => {
    stale.current = true;
    if (focused.current) void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(
    () =>
      bus.subscribe(scopes, () => {
        if (focused.current) void reload();
        else stale.current = true;
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [bus, reload, scopes.join('|')],
  );

  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      if (stale.current) void reload();
      return () => {
        focused.current = false;
      };
    }, [reload]),
  );

  return { data, reload, setData };
}
