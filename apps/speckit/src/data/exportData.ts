// T413 — "Export my data" (TR-10, FR-506, FR-507). Reads an owner-scoped local snapshot and
// returns file contents; writing and sharing happen in the screen. Original units are kept and
// targets are separate from actuals (CONTRACTS reports).
import { monthReport, previousMonth } from '../domain/progress';
import { toCsv } from '../domain/csv';
import type { Unit } from '../domain/types';
import type { SqlDriver } from './driver';
import { listBodyweight } from './p5';
import { loadProgressWorkouts } from './progress';

export type ExportChoice = { from: string | null; to: string; sets: boolean; reports: boolean; bodyweight: boolean };
export type ExportFile = { name: string; rows: number; content: string };

const SET_HEADER = [
  'workout_id', 'workout_date', 'workout_state', 'routine_name', 'exercise_id', 'exercise_name', 'entry_position', 'set_position', 'phase', 'state',
  'target_reps', 'target_seconds', 'target_load', 'target_unit', 'target_rir_min', 'target_rir_max',
  'actual_load', 'actual_unit', 'actual_reps', 'actual_seconds', 'actual_rir',
] as const;

const tenths = (v: number | null) => (v == null ? null : (v / 10).toString());

export async function buildExport(db: SqlDriver, owner: string, c: ExportChoice, display: Unit, today: string): Promise<ExportFile[]> {
  const files: ExportFile[] = [];
  if (c.sets) {
    const rows = await db.all<Record<string, string | number | null>>(
      `SELECT w.id AS workout_id, w.workout_date, w.state AS workout_state, w.routine_name, e.exercise_id, x.name AS exercise_name,
              e.position AS entry_position, s.position AS set_position, s.phase, s.state, s.target_reps, s.target_seconds,
              s.target_load_tenths, s.target_unit, s.target_rir_min, s.target_rir_max, s.actual_load_tenths, s.actual_unit,
              s.actual_reps, s.actual_seconds, s.actual_rir
         FROM workout w JOIN entry e ON e.workout_id = w.id JOIN exercise x ON x.id = e.exercise_id JOIN set_row s ON s.entry_id = e.id
        WHERE w.owner_id = ? AND (? IS NULL OR w.workout_date >= ?) AND w.workout_date <= ?
        ORDER BY w.workout_date, w.id, e.position, s.position`,
      [owner, c.from, c.from, c.to],
    );
    const data = rows.map((r) => [
      r.workout_id, r.workout_date, r.workout_state, r.routine_name, r.exercise_id, r.exercise_name, r.entry_position, r.set_position, r.phase, r.state,
      r.target_reps, r.target_seconds, tenths(r.target_load_tenths as number | null), r.target_unit, r.target_rir_min, r.target_rir_max,
      tenths(r.actual_load_tenths as number | null), r.actual_unit, r.actual_reps, r.actual_seconds, r.actual_rir,
    ]);
    files.push({ name: 'sets.csv', rows: data.length, content: toCsv(SET_HEADER, data.length ? data : [['No sets in this period.']]) });
  }
  if (c.reports) {
    const workouts = await loadProgressWorkouts(db, owner, null, c.to);
    const first = c.from ?? workouts[0]?.date ?? today;
    const months: string[] = [];
    for (let m = c.to.slice(0, 7); m >= first.slice(0, 7); m = previousMonth(m)) months.unshift(m);
    const data = months.map((m) => {
      const r = monthReport(workouts, m, today, display);
      return [
        m, r.inProgress ? 'yes' : 'no', r.current.sessions, r.current.sets, Math.round(r.current.volume * 10) / 10, display,
        r.days, r.compareCurrent.sessions, r.comparePrevious.sessions, Math.round(r.comparePrevious.volume * 10) / 10,
        r.milestones.map((x) => `${x.exerciseName} ${x.loadTenths / 10} ${x.unit} x ${x.reps} (${x.date})`).join('; '),
      ];
    });
    files.push({
      name: 'monthly.csv',
      rows: data.length,
      content: toCsv(
        ['month', 'in_progress', 'sessions', 'working_sets', 'weighted_volume', 'volume_unit', 'compared_days', 'sessions_same_days', 'previous_sessions_same_days', 'previous_volume_same_days', 'new_bests'],
        data,
      ),
    });
  }
  if (c.bodyweight) {
    const data = (await listBodyweight(db, owner)).filter((r) => (!c.from || r.date >= c.from) && r.date <= c.to).map((r) => [r.date, r.loadTenths / 10, r.unit]);
    files.push({ name: 'bodyweight.csv', rows: data.length, content: toCsv(['date', 'weight', 'unit'], data) });
  }
  return files;
}
