// T028 — finish summary (FR-010, FR-024).
import { describe, expect, it } from 'vitest';
import { formatDuration, summarize } from '../../src/domain/summary';

const set = (state: 'done' | 'pending' | 'skipped', a: { load?: number; unit?: 'kg' | 'lb'; reps?: number; seconds?: number } = {}) => ({
  state,
  actualLoadTenths: a.load ?? null,
  actualUnit: a.unit ?? null,
  actualReps: a.reps ?? null,
  actualSeconds: a.seconds ?? null,
});

const workout = {
  workoutDate: '2026-11-30',
  startedAt: 1_000_000,
  finishedAt: 1_000_000 + 50 * 60_000,
  entries: [
    { exercise: { name: 'Bench', loggingType: 'weight_reps' as const }, sets: [set('done', { load: 600, unit: 'kg' as const, reps: 8 }), set('done', { load: 1323, unit: 'lb' as const, reps: 8 })] },
    { exercise: { name: 'Pushups', loggingType: 'reps' as const }, sets: [set('done', { reps: 15 }), set('skipped')] },
    { exercise: { name: 'Plank', loggingType: 'seconds' as const }, sets: [set('done', { seconds: 45 }), set('pending')] },
  ],
};

describe('summarize', () => {
  it('counts completed sets, planned rows and separates work types', () => {
    const s = summarize(workout, 'kg');
    expect(s.exercises.map((e) => [e.name, e.doneSets])).toEqual([
      ['Bench', 2],
      ['Pushups', 1],
      ['Plank', 1],
    ]);
    expect(s.doneSets).toBe(4);
    expect(s.totalRows).toBe(6);
    expect(s.weightedVolume).toBeCloseTo(960.083, 2);
    expect(s.repsOnlyTotal).toBe(15);
    expect(s.secondsTotal).toBe(45);
    expect(s.durationMs).toBe(50 * 60_000);
  });

  it('reports volume in the display unit', () => {
    expect(summarize(workout, 'lb').weightedVolume).toBeCloseTo(2116.62, 1);
  });

  it('has no duration for a workout logged on an earlier date', () => {
    expect(summarize({ ...workout, startedAt: null, finishedAt: null }, 'kg').durationMs).toBeNull();
  });

  it('formats durations plainly', () => {
    expect(formatDuration(null)).toBe('Not recorded');
    expect(formatDuration(50 * 60_000)).toBe('50 min');
    expect(formatDuration(75 * 60_000)).toBe('1 h 15 min');
    expect(formatDuration(40_000)).toBe('Under 1 min');
  });
});
