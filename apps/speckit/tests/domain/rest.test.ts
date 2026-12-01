// T054 — rest countdown state machine (FR-027).
import { describe, expect, it } from 'vitest';
import { addTime, pauseRest, remainingMs, resumeRest, startRest } from '../../src/domain/rest';

const T0 = 1_000_000;

describe('rest state machine', () => {
  it('starts from an absolute deadline', () => {
    const s = startRest('set-1', 90, T0);
    expect(s).toEqual({ setId: 'set-1', deadlineAt: T0 + 90_000, remainingMs: null });
    expect(remainingMs(s, T0 + 10_000)).toBe(80_000);
  });

  it('keeps correct time across a restart because only the deadline is stored', () => {
    const s = startRest('set-1', 90, T0);
    expect(remainingMs(s, T0 + 10_000)).toBe(80_000); // the app was closed for 10 s
  });

  it('pauses with the remaining time and resumes from it', () => {
    const paused = pauseRest(startRest('set-1', 90, T0), T0 + 20_000);
    expect(paused).toMatchObject({ deadlineAt: null, remainingMs: 70_000 });
    expect(remainingMs(paused, T0 + 500_000)).toBe(70_000); // frozen while paused
    const resumed = resumeRest(paused, T0 + 500_000);
    expect(resumed).toMatchObject({ deadlineAt: T0 + 570_000, remainingMs: null });
  });

  it('adds 30 s whether running or paused', () => {
    const running = addTime(startRest('s', 60, T0), 30_000, T0 + 10_000);
    expect(remainingMs(running, T0 + 10_000)).toBe(80_000);
    const paused = addTime(pauseRest(startRest('s', 60, T0), T0 + 10_000), 30_000, T0 + 10_000);
    expect(paused.remainingMs).toBe(80_000);
  });

  it('adding time after the deadline restarts from now', () => {
    const s = addTime(startRest('s', 60, T0), 30_000, T0 + 120_000);
    expect(remainingMs(s, T0 + 120_000)).toBe(30_000);
  });

  it('never goes negative after the deadline', () => {
    expect(remainingMs(startRest('s', 60, T0), T0 + 600_000)).toBe(0);
  });

  it('resuming or pausing the wrong state is a no-op', () => {
    const running = startRest('s', 60, T0);
    expect(resumeRest(running, T0 + 1)).toBe(running);
    const paused = pauseRest(running, T0 + 1);
    expect(pauseRest(paused, T0 + 2)).toBe(paused);
  });
});
