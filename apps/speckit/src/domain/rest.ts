// T056 — rest countdown state machine (FR-027, research R8). Only an absolute deadline (running)
// or the remaining time (paused) is stored, so the countdown is right after the app restarts.

export type RestState = { setId: string; deadlineAt: number | null; remainingMs: number | null };

export function startRest(setId: string, seconds: number, now: number): RestState {
  return { setId, deadlineAt: now + seconds * 1000, remainingMs: null };
}

export function remainingMs(s: RestState, now: number): number {
  if (s.deadlineAt != null) return Math.max(0, s.deadlineAt - now);
  return Math.max(0, s.remainingMs ?? 0);
}

export function isRunning(s: RestState): boolean {
  return s.deadlineAt != null;
}

export function pauseRest(s: RestState, now: number): RestState {
  if (s.deadlineAt == null) return s;
  return { ...s, deadlineAt: null, remainingMs: remainingMs(s, now) };
}

export function resumeRest(s: RestState, now: number): RestState {
  if (s.deadlineAt != null) return s;
  return { ...s, deadlineAt: now + (s.remainingMs ?? 0), remainingMs: null };
}

/** +30 s (FR-027). After the deadline has passed, the extra time counts from now. */
export function addTime(s: RestState, ms: number, now: number): RestState {
  if (s.deadlineAt != null) return { ...s, deadlineAt: Math.max(s.deadlineAt, now) + ms };
  return { ...s, remainingMs: (s.remainingMs ?? 0) + ms };
}

/** "1:30" for the rest bar. */
export function formatCountdown(ms: number): string {
  const total = Math.ceil(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
