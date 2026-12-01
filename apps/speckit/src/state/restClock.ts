// T058 — one-second rest clock. The countdown is derived from the stored deadline every tick, so
// it is correct after the app is reopened (FR-027, research R8).
import { useEffect, useState } from 'react';
import { isRunning, remainingMs, type RestState } from '../domain/rest';
import { useScoped, useSession } from './session';

export function useRestClock() {
  const { repo } = useSession();
  const { data: rest } = useScoped(['rest', 'activeWorkout'], () => repo.getRestState());
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    // Tick right away when the countdown changes (so a new deadline never shows stale time),
    // then once a second while it runs.
    const first = setTimeout(() => setNow(Date.now()), 0);
    if (!rest || !isRunning(rest)) return () => clearTimeout(first);
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [rest]);

  const state: RestState | null = rest ?? null;
  return {
    rest: state,
    running: !!state && isRunning(state),
    remaining: state ? remainingMs(state, now) : 0,
    control: (action: 'pause' | 'resume' | 'add30' | 'skip') => repo.restControl(action),
  };
}
