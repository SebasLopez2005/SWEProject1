// T073 — development-only data for SC-003 (30 finished workouts). Constitution: shortcuts are
// explicitly gated. The caller must pass `allow: __DEV__`, and the only caller is the Settings
// "Developer" section, which is not rendered in release builds. Seeded workouts are ordinary
// local records (they queue outbox operations like any workout), so use it on test devices only.
import { addDays, todayLocal } from '../domain/dates';
import type { Unit } from '../domain/types';
import { RepositoryError, type Repository } from './repository';

const PLAN: { name: string; sets: { load?: number; reps?: number; seconds?: number }[] }[] = [
  { name: 'Barbell Bench Press - Medium Grip', sets: [{ load: 600, reps: 8 }, { load: 625, reps: 6 }, { load: 625, reps: 6 }] },
  { name: 'Barbell Squat', sets: [{ load: 800, reps: 5 }, { load: 800, reps: 5 }, { load: 800, reps: 5 }] },
  { name: 'Pushups', sets: [{ reps: 15 }, { reps: 12 }] },
  { name: 'Plank', sets: [{ seconds: 45 }, { seconds: 40 }] },
];

/** Adds `count` finished workouts on the `count` days before today. Returns how many were added. */
export async function seedFinishedWorkouts(repo: Repository, opts: { allow: boolean; count?: number; now?: Date }): Promise<number> {
  if (!opts.allow) throw new RepositoryError('VALIDATION', 'Sample data is only available in development builds.');
  if (await repo.getActiveWorkout()) throw new RepositoryError('VALIDATION', 'Finish or discard the unfinished workout first.');
  const unit: Unit = (await repo.getSettings()).unit ?? 'kg';
  const ids: string[] = [];
  for (const p of PLAN) {
    const match = (await repo.searchExercises({ text: p.name, limit: 50 })).find((e) => e.name === p.name);
    if (!match) throw new RepositoryError('NOT_FOUND', `Catalog exercise "${p.name}" is missing.`);
    ids.push(match.id);
  }
  const today = todayLocal(opts.now);
  const count = opts.count ?? 30;
  for (let day = count; day >= 1; day--) {
    const w = await repo.startWorkout({ date: addDays(today, -day) });
    let view = w;
    for (let i = 0; i < PLAN.length; i++) {
      view = await repo.addEntry(w.id, ids[i]);
      const entry = view.entries[view.entries.length - 1];
      for (const s of PLAN[i].sets) {
        // Small progression so "Last time" and suggestions vary across the month.
        const load = s.load != null ? s.load + Math.floor((count - day) / 5) * 25 : null;
        await repo.recordSet(entry.id, null, { loadTenths: load, unit, reps: s.reps ?? null, seconds: s.seconds ?? null });
      }
    }
    await repo.finishWorkout(w.id);
  }
  await repo.restControl('skip').catch(() => undefined);
  return count;
}
