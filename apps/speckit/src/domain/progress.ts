// P4 — pure progress calculations (specs/004-progress). Inputs are finished workouts with their
// done working sets; dates are YYYY-MM-DD strings so timezones never move them (Constitution IV).
import { addDays } from './dates';
import { MUSCLE_TO_SLUGS, type FigureSlug } from './muscles';
import type { LoggingType, Unit } from './types';
import { toUnit } from './units';

export type PSet = { loadTenths: number | null; unit: Unit | null; reps: number | null; seconds: number | null };
export type PEntry = { exerciseId: string; exerciseName: string; loggingType: LoggingType; primary: string[]; secondary: string[]; sets: PSet[] };
export type PWorkout = { id: string; date: string; entries: PEntry[] };

export type Period = '4w' | '12w' | '1y' | 'all';
export const PERIOD_LABEL: Record<Period, string> = { '4w': '4 weeks', '12w': '12 weeks', '1y': '1 year', all: 'All time' };

/** FR-402: finite periods include today; all time starts at the earliest finished workout. */
export function periodRange(period: Period, today: string, earliest: string | null): { from: string; to: string } | null {
  if (period === 'all') return earliest ? { from: earliest, to: today } : null;
  const days = period === '4w' ? 27 : period === '12w' ? 83 : 364;
  return { from: addDays(today, -days), to: today };
}

function inRange(date: string, r: { from: string; to: string } | null) {
  return !!r && date >= r.from && date <= r.to;
}

export function entryValue(e: PEntry, display: Unit): number {
  if (e.loggingType === 'weight_reps') {
    return e.sets.reduce((n, s) => (s.loadTenths != null && s.unit && s.reps ? n + toUnit(s.loadTenths, s.unit, display) * s.reps : n), 0);
  }
  if (e.loggingType === 'reps') return e.sets.reduce((n, s) => n + (s.reps ?? 0), 0);
  return e.sets.reduce((n, s) => n + (s.seconds ?? 0), 0);
}

export type SeriesPoint = { workoutId: string; date: string; value: number };

/** FR-401: one point per workout with done sets of the exercise, oldest first. */
export function exerciseSeries(workouts: readonly PWorkout[], exerciseId: string, display: Unit, range: { from: string; to: string } | null): SeriesPoint[] {
  return workouts
    .filter((w) => inRange(w.date, range))
    .map((w) => {
      const entries = w.entries.filter((e) => e.exerciseId === exerciseId && e.sets.length);
      if (!entries.length) return null;
      return { workoutId: w.id, date: w.date, value: entries.reduce((n, e) => n + entryValue(e, display), 0) };
    })
    .filter((p): p is SeriesPoint => p !== null)
    .sort((a, b) => (a.date === b.date ? a.workoutId.localeCompare(b.workoutId) : a.date.localeCompare(b.date)));
}

/** Monday of the week containing `date` (weeks start Monday, SCOPE.md). */
export function weekStart(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 Sunday
  return addDays(date, -((dow + 6) % 7));
}

export type WeekBucket = { weekStart: string; value: number; workoutIds: string[]; partial: boolean };

/** FR-403: weighted volume per Monday week, zero-filled within the range. */
export function weeklyVolume(workouts: readonly PWorkout[], display: Unit, range: { from: string; to: string }, today: string): WeekBucket[] {
  const buckets = new Map<string, WeekBucket>();
  const last = weekStart(range.to);
  for (let w = weekStart(range.from); w <= last; w = addDays(w, 7)) {
    buckets.set(w, { weekStart: w, value: 0, workoutIds: [], partial: w === weekStart(today) });
  }
  for (const w of workouts) {
    if (!inRange(w.date, range)) continue;
    const b = buckets.get(weekStart(w.date));
    if (!b) continue;
    const v = w.entries.filter((e) => e.loggingType === 'weight_reps').reduce((n, e) => n + entryValue(e, display), 0);
    if (v > 0 || w.entries.some((e) => e.sets.length)) b.workoutIds.push(w.id);
    b.value += v;
  }
  return [...buckets.values()];
}

/** FR-403: sentence comparing the latest two weeks (absolute difference when the earlier is 0). */
export function compareLastTwo(buckets: readonly WeekBucket[], unit: Unit, fmt: (n: number) => string): string {
  if (buckets.length < 2) return 'Two weeks are needed for a comparison.';
  const [prev, cur] = buckets.slice(-2);
  const label = cur.partial ? 'This week so far' : 'Last week';
  if (prev.value === 0) return `${label}: ${fmt(cur.value)} ${unit}, ${fmt(cur.value)} ${unit} more than the week before (which had none).`;
  const pct = Math.round(((cur.value - prev.value) / prev.value) * 100);
  return `${label}: ${fmt(cur.value)} ${unit}, ${pct >= 0 ? `${pct}% more` : `${-pct}% less`} than the week before (${fmt(prev.value)} ${unit}).`;
}

export type Band = 0 | 1 | 2 | 3 | 4;
export const BAND_LABEL = ['0', 'under 3', '3–6', '6–10', '10+'] as const;
export function band(score: number): Band {
  if (score <= 0) return 0;
  if (score < 3) return 1;
  if (score < 6) return 2;
  if (score < 10) return 3;
  return 4;
}

export type RegionScore = { slug: FigureSlug; score: number; band: Band; contributions: { exerciseName: string; sets: number; credit: number }[] };

/** FR-406: +1.0 per completed working set to primary regions, +0.5 to secondary; primary wins. */
export function muscleScores(workouts: readonly PWorkout[], range: { from: string; to: string }): { regions: RegionScore[]; unmappedSets: number } {
  const regions = new Map<FigureSlug, RegionScore>();
  let unmappedSets = 0;
  for (const w of workouts) {
    if (!inRange(w.date, range)) continue;
    for (const e of w.entries) {
      const n = e.sets.length;
      if (!n) continue;
      const credit = new Map<FigureSlug, number>();
      for (const m of e.secondary) for (const s of MUSCLE_TO_SLUGS[m] ?? []) if (!credit.has(s)) credit.set(s, 0.5);
      for (const m of e.primary) for (const s of MUSCLE_TO_SLUGS[m] ?? []) credit.set(s, 1);
      if (!credit.size) {
        unmappedSets += n;
        continue;
      }
      for (const [slug, c] of credit) {
        const r = regions.get(slug) ?? { slug, score: 0, band: 0 as Band, contributions: [] };
        r.score += c * n;
        const existing = r.contributions.find((x) => x.exerciseName === e.exerciseName);
        if (existing) {
          existing.sets += n;
          existing.credit += c * n;
        } else r.contributions.push({ exerciseName: e.exerciseName, sets: n, credit: c * n });
        regions.set(slug, r);
      }
    }
  }
  const list = [...regions.values()].map((r) => ({ ...r, band: band(r.score) })).sort((a, b) => b.score - a.score);
  return { regions: list, unmappedSets };
}

export type MonthStats = { sessions: number; sets: number; volume: number };
export type Milestone = { exerciseName: string; loadTenths: number; unit: Unit; reps: number; date: string };
/**
 * `current` is the whole month (or the month so far). The comparison uses equal elapsed days in
 * both months, capped at the shorter month: `compareCurrent` vs `comparePrevious` over `days`.
 */
export type MonthReport = {
  month: string;
  inProgress: boolean;
  days: number;
  current: MonthStats;
  compareCurrent: MonthStats;
  comparePrevious: MonthStats;
  milestones: Milestone[];
};

const daysInMonth = (month: string) => {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
};
export const previousMonth = (month: string) => {
  const [y, m] = month.split('-').map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
};

function stats(workouts: readonly PWorkout[], from: string, to: string, display: Unit): MonthStats {
  const ws = workouts.filter((w) => w.date >= from && w.date <= to && w.entries.some((e) => e.sets.length));
  return {
    sessions: ws.length,
    sets: ws.reduce((n, w) => n + w.entries.reduce((k, e) => k + e.sets.length, 0), 0),
    volume: ws.reduce((n, w) => n + w.entries.filter((e) => e.loggingType === 'weight_reps').reduce((k, e) => k + entryValue(e, display), 0), 0),
  };
}

/**
 * FR-409: a month's sessions, working sets, volume and lift milestones, compared with the
 * previous month on equal elapsed days (both capped at the shorter period).
 */
export function monthReport(workouts: readonly PWorkout[], month: string, today: string, display: Unit): MonthReport {
  const inProgress = today.slice(0, 7) === month;
  const prev = previousMonth(month);
  const elapsed = inProgress ? Number(today.slice(8, 10)) : daysInMonth(month);
  const days = Math.min(elapsed, daysInMonth(prev));
  const pad = (n: number) => String(n).padStart(2, '0');
  const current = stats(workouts, `${month}-01`, `${month}-${pad(elapsed)}`, display);
  const compareCurrent = stats(workouts, `${month}-01`, `${month}-${pad(days)}`, display);
  const comparePrevious = stats(workouts, `${prev}-01`, `${prev}-${pad(days)}`, display);
  // Milestones: the month's heaviest weighted working set per exercise that beats every earlier best.
  const best = new Map<string, number>();
  const milestones: Milestone[] = [];
  const sorted = [...workouts].sort((a, b) => a.date.localeCompare(b.date));
  for (const w of sorted) {
    if (w.date > `${month}-31`) break;
    for (const e of w.entries) {
      if (e.loggingType !== 'weight_reps') continue;
      for (const s of e.sets) {
        if (s.loadTenths == null || !s.unit || !s.reps) continue;
        const kg = toUnit(s.loadTenths, s.unit, 'kg');
        const prior = best.get(e.exerciseId) ?? 0;
        if (kg > prior + 1e-9) {
          best.set(e.exerciseId, kg);
          if (w.date.startsWith(month) && prior > 0) {
            const i = milestones.findIndex((x) => x.exerciseName === e.exerciseName);
            const m = { exerciseName: e.exerciseName, loadTenths: s.loadTenths, unit: s.unit, reps: s.reps, date: w.date };
            if (i >= 0) milestones[i] = m;
            else milestones.push(m);
          }
        }
      }
    }
  }
  return { month, inProgress, days, current, compareCurrent, comparePrevious, milestones };
}
