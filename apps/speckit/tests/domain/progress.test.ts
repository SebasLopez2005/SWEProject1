// T302, T305, T308, T310, T313 — P4 calculations against hand-computed values (SC-401–SC-403).
import { describe, expect, it } from 'vitest';
import {
  band,
  compareLastTwo,
  exerciseSeries,
  monthReport,
  muscleScores,
  periodRange,
  weekStart,
  weeklyVolume,
  type PEntry,
  type PWorkout,
} from '../../src/domain/progress';

const bench = (sets: [number, 'kg' | 'lb', number][]): PEntry => ({
  exerciseId: 'ex-bench',
  exerciseName: 'Bench',
  loggingType: 'weight_reps',
  primary: ['chest'],
  secondary: ['shoulders', 'triceps'],
  sets: sets.map(([loadTenths, unit, reps]) => ({ loadTenths, unit, reps, seconds: null })),
});
const pushups = (reps: number[]): PEntry => ({
  exerciseId: 'ex-pushup',
  exerciseName: 'Pushups',
  loggingType: 'reps',
  primary: ['chest'],
  secondary: [],
  sets: reps.map((r) => ({ loadTenths: null, unit: null, reps: r, seconds: null })),
});
const plank = (secs: number[]): PEntry => ({
  exerciseId: 'ex-plank',
  exerciseName: 'Plank',
  loggingType: 'seconds',
  primary: ['abdominals'],
  secondary: [],
  sets: secs.map((s) => ({ loadTenths: null, unit: null, reps: null, seconds: s })),
});
const w = (id: string, date: string, ...entries: PEntry[]): PWorkout => ({ id, date, entries });

describe('periods and weeks', () => {
  it('finite periods end today and include it; all time starts at the earliest workout (FR-402)', () => {
    expect(periodRange('4w', '2026-12-10', null)).toEqual({ from: '2026-11-13', to: '2026-12-10' });
    expect(periodRange('12w', '2026-12-10', null)).toEqual({ from: '2026-09-18', to: '2026-12-10' });
    expect(periodRange('all', '2026-12-10', '2026-01-05')).toEqual({ from: '2026-01-05', to: '2026-12-10' });
    expect(periodRange('all', '2026-12-10', null)).toBeNull();
  });

  it('weeks start on Monday, from the calendar date alone', () => {
    expect(weekStart('2026-12-01')).toBe('2026-11-30'); // Tuesday → Monday
    expect(weekStart('2026-11-30')).toBe('2026-11-30'); // Monday
    expect(weekStart('2026-12-06')).toBe('2026-11-30'); // Sunday
    expect(weekStart('2027-01-01')).toBe('2026-12-28');
  });
});

describe('exercise series (FR-401, SC-401)', () => {
  const data = [
    w('a', '2026-11-02', bench([[600, 'kg', 5], [600, 'kg', 5]])), // 600 kg
    w('b', '2026-11-09', bench([[1350, 'lb', 5]])), // 135 lb × 5
    w('c', '2026-11-16', pushups([10, 8]), plank([30])),
    w('d', '2026-11-20', bench([[600, 'kg', 5]]), bench([[500, 'kg', 2]])), // two entries → one point
  ];

  it('weighted volume in the display unit, converted from unrounded values', () => {
    const kg = exerciseSeries(data, 'ex-bench', 'kg', { from: '2026-11-01', to: '2026-11-30' });
    expect(kg.map((p) => p.workoutId)).toEqual(['a', 'b', 'd']);
    expect(kg[0].value).toBe(600);
    expect(kg[1].value).toBeCloseTo(675 / 2.20462, 6);
    expect(kg[2].value).toBe(400);
    const lb = exerciseSeries(data, 'ex-bench', 'lb', { from: '2026-11-01', to: '2026-11-30' });
    expect(lb[1].value).toBeCloseTo(675, 9);
    expect(lb[0].value).toBeCloseTo(600 * 2.20462, 9);
  });

  it('reps-only and timed exercises use total reps and total seconds', () => {
    expect(exerciseSeries(data, 'ex-pushup', 'kg', { from: '2026-11-01', to: '2026-11-30' })[0].value).toBe(18);
    expect(exerciseSeries(data, 'ex-plank', 'kg', { from: '2026-11-01', to: '2026-11-30' })[0].value).toBe(30);
  });

  it('keeps only workouts inside the period', () => {
    expect(exerciseSeries(data, 'ex-bench', 'kg', { from: '2026-11-10', to: '2026-11-30' }).map((p) => p.workoutId)).toEqual(['d']);
  });
});

describe('weekly volume (FR-403)', () => {
  const data = [w('a', '2026-11-17', bench([[1000, 'kg', 5]])), w('b', '2026-12-02', bench([[1000, 'kg', 6]]))];
  const range = { from: '2026-11-13', to: '2026-12-10' };

  it('zero-fills Monday weeks across the period and marks the current week partial', () => {
    const b = weeklyVolume(data, 'kg', range, '2026-12-10');
    expect(b.map((x) => [x.weekStart, x.value])).toEqual([
      ['2026-11-09', 0],
      ['2026-11-16', 500],
      ['2026-11-23', 0],
      ['2026-11-30', 600],
      ['2026-12-07', 0],
    ]);
    expect(b.filter((x) => x.partial).map((x) => x.weekStart)).toEqual(['2026-12-07']);
    expect(b[1].workoutIds).toEqual(['a']);
  });

  it('compares the last two weeks, with the absolute difference after an empty week', () => {
    const fmt = (n: number) => String(Math.round(n));
    const b = weeklyVolume(data, 'kg', range, '2026-12-10');
    expect(compareLastTwo(b, 'kg', fmt)).toBe('This week so far: 0 kg, 100% less than the week before (600 kg).');
    const b2 = weeklyVolume(data, 'kg', { from: '2026-11-13', to: '2026-12-06' }, '2026-12-06');
    expect(compareLastTwo(b2, 'kg', fmt)).toBe('This week so far: 600 kg, 600 kg more than the week before (which had none).');
  });
});

describe('muscle map (FR-406, SC-402)', () => {
  const range = { from: '2026-11-24', to: '2026-11-30' };

  it('four bench sets: chest 4.0, shoulders and triceps 2.0; band 3–6 for chest', () => {
    const { regions, unmappedSets } = muscleScores([w('a', '2026-11-28', bench([[600, 'kg', 5], [600, 'kg', 5], [600, 'kg', 5], [600, 'kg', 5]]))], range);
    const by = Object.fromEntries(regions.map((r) => [r.slug, r.score]));
    expect(by).toEqual({ chest: 4, deltoids: 2, triceps: 2 });
    expect(regions.find((r) => r.slug === 'chest')?.band).toBe(2);
    expect(regions[0].contributions).toEqual([{ exerciseName: 'Bench', sets: 4, credit: 4 }]);
    expect(unmappedSets).toBe(0);
  });

  it('primary wins when a muscle is both primary and secondary; unmapped sets are counted; outside the period adds nothing', () => {
    const odd: PEntry = { ...bench([[600, 'kg', 5]]), primary: ['chest'], secondary: ['chest'] };
    const none: PEntry = { ...pushups([10, 10]), primary: [], secondary: [] };
    const { regions, unmappedSets } = muscleScores([w('a', '2026-11-28', odd, none), w('b', '2026-11-01', bench([[600, 'kg', 5]]))], range);
    expect(regions).toEqual([{ slug: 'chest', score: 1, band: 1, contributions: [{ exerciseName: 'Bench', sets: 1, credit: 1 }] }]);
    expect(unmappedSets).toBe(2);
  });

  it('bands are 0, under 3, 3–6, 6–10, 10+', () => {
    expect([0, 0.5, 2.5, 3, 5.5, 6, 9.5, 10, 30].map(band)).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4]);
  });
});

describe('monthly report (FR-409, SC-403)', () => {
  const data = [
    w('o1', '2026-10-15', bench([[600, 'kg', 5]])),
    w('n1', '2026-11-03', bench([[600, 'kg', 5]])),
    w('n2', '2026-11-25', bench([[650, 'kg', 5]])),
    w('d1', '2026-12-04', bench([[700, 'kg', 5], [700, 'kg', 5]]), pushups([10])),
  ];

  it('an in-progress month compares the same elapsed days of the previous month', () => {
    const r = monthReport(data, '2026-12', '2026-12-10', 'kg');
    expect(r.inProgress).toBe(true);
    expect(r.days).toBe(10);
    expect(r.current).toEqual({ sessions: 1, sets: 3, volume: 700 });
    expect(r.comparePrevious).toEqual({ sessions: 1, sets: 1, volume: 300 }); // Nov 1–10 only
    expect(r.milestones).toEqual([{ exerciseName: 'Bench', loadTenths: 700, unit: 'kg', reps: 5, date: '2026-12-04' }]);
  });

  it('a finished month compares whole months capped at the shorter one', () => {
    const r = monthReport(data, '2026-11', '2026-12-10', 'kg');
    expect(r.inProgress).toBe(false);
    expect(r.days).toBe(30); // November has 30 days, October 31
    expect(r.current).toEqual({ sessions: 2, sets: 2, volume: 625 });
    expect(r.comparePrevious).toEqual({ sessions: 1, sets: 1, volume: 300 });
    expect(r.milestones.map((m) => m.loadTenths)).toEqual([650]);
    const mar = monthReport([], '2027-03', '2027-04-02', 'kg');
    expect(mar.days).toBe(28);
  });

  it('the first time an exercise is logged is not a milestone', () => {
    expect(monthReport(data, '2026-10', '2026-12-10', 'kg').milestones).toEqual([]);
  });
});
