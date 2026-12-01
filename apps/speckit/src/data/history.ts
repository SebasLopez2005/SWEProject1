// T207, T211, T216 — finished-workout history with keyset paging (research R26) and one
// exercise's sessions (R30). Reads only; corrections go through the repository.
import type { SqlDriver, SqlValue } from './driver';
import { mapSet, type SetView } from './workouts';

export type HistoryCursor = { date: string; id: string };
export type HistoryFilters = { from?: string | null; to?: string | null; exerciseId?: string | null };
export type HistoryRow = { id: string; workoutDate: string; routineName: string | null; names: string[]; moreCount: number; doneSets: number };
export type ExerciseSession = { workoutId: string; workoutDate: string; sets: SetView[] };

export const PAGE_SIZE = 30;

export async function listHistory(
  db: SqlDriver,
  ownerId: string,
  opts: HistoryFilters & { after?: HistoryCursor | null; limit?: number } = {},
): Promise<{ rows: HistoryRow[]; next: HistoryCursor | null }> {
  const limit = opts.limit ?? PAGE_SIZE;
  const where = ["w.owner_id = ?", "w.state = 'finished'"];
  const params: SqlValue[] = [ownerId];
  if (opts.from) {
    where.push('w.workout_date >= ?');
    params.push(opts.from);
  }
  if (opts.to) {
    where.push('w.workout_date <= ?');
    params.push(opts.to);
  }
  if (opts.exerciseId) {
    where.push(`EXISTS (SELECT 1 FROM entry e JOIN set_row s ON s.entry_id = e.id
                        WHERE e.workout_id = w.id AND e.exercise_id = ? AND s.state = 'done' AND s.phase = 'working')`);
    params.push(opts.exerciseId);
  }
  if (opts.after) {
    // Keyset on (date desc, id desc): equal dates never skip or repeat (SC-301).
    where.push('(w.workout_date < ? OR (w.workout_date = ? AND w.id < ?))');
    params.push(opts.after.date, opts.after.date, opts.after.id);
  }
  const workouts = await db.all<{ id: string; workout_date: string; routine_name: string | null }>(
    `SELECT w.id, w.workout_date, w.routine_name FROM workout w WHERE ${where.join(' AND ')}
      ORDER BY w.workout_date DESC, w.id DESC LIMIT ?`,
    [...params, limit + 1],
  );
  const page = workouts.slice(0, limit);
  const rows: HistoryRow[] = [];
  for (const w of page) {
    const entries = await db.all<{ name: string; done: number }>(
      `SELECT x.name, (SELECT COUNT(*) FROM set_row s WHERE s.entry_id = e.id AND s.state = 'done' AND s.phase = 'working') AS done
         FROM entry e JOIN exercise x ON x.id = e.exercise_id WHERE e.workout_id = ? ORDER BY e.position`,
      [w.id],
    );
    const withSets = entries.filter((e) => e.done > 0);
    rows.push({
      id: w.id,
      workoutDate: w.workout_date,
      routineName: w.routine_name,
      names: withSets.slice(0, 3).map((e) => e.name),
      moreCount: Math.max(0, withSets.length - 3),
      doneSets: withSets.reduce((n, e) => n + e.done, 0),
    });
  }
  const last = page[page.length - 1];
  return { rows, next: workouts.length > limit && last ? { date: last.workout_date, id: last.id } : null };
}

export async function exerciseHistory(db: SqlDriver, ownerId: string, exerciseId: string): Promise<ExerciseSession[]> {
  const workouts = await db.all<{ id: string; workout_date: string }>(
    `SELECT DISTINCT w.id, w.workout_date FROM workout w JOIN entry e ON e.workout_id = w.id JOIN set_row s ON s.entry_id = e.id
      WHERE w.owner_id = ? AND w.state = 'finished' AND e.exercise_id = ? AND s.state = 'done' AND s.phase = 'working'
      ORDER BY w.workout_date DESC, w.finished_at DESC`,
    [ownerId, exerciseId],
  );
  const out: ExerciseSession[] = [];
  for (const w of workouts) {
    const sets = await db.all<Parameters<typeof mapSet>[0]>(
      `SELECT s.* FROM set_row s JOIN entry e ON e.id = s.entry_id
        WHERE e.workout_id = ? AND e.exercise_id = ? AND s.state = 'done' AND s.phase = 'working' ORDER BY e.position, s.position`,
      [w.id, exerciseId],
    );
    out.push({ workoutId: w.id, workoutDate: w.workout_date, sets: sets.map(mapSet) });
  }
  return out;
}
