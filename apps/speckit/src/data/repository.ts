// T021 — repository core (contracts/repository.md). The only module that writes the database.
// Every mutation: one transaction that writes the aggregate and one outbox row, then emits the
// scopes it touched (Constitution II, FR-012, FR-013). Later phases add workout and routine
// methods to this class.
import type { ChangeScope } from '../state/changes';
import { isFutureDate, isValidDateString, todayLocal } from '../domain/dates';
import { expoWeekday } from '../domain/reminders';
import { buildExport, type ExportChoice, type ExportFile } from './exportData';
import { evaluateGoal, type GoalStatus } from '../domain/goals';
import { prefillAdHoc, type Prefill } from '../domain/prefill';
import { addTime, pauseRest, resumeRest, startRest, type RestState } from '../domain/rest';
import { normalizeName, validateActual, validateDefaultRest, validateRoutineItem, validateRoutineName } from '../domain/validation';
import type { Actuals, Exercise, LoggingType, Settings, TextScale, Unit } from '../domain/types';
import { seedCatalog, type CatalogFile } from './catalog';
import type { SqlDriver, SqlValue } from './driver';
import { appendOperation, listOperations, type OutboxOperation } from './outbox';
import { migrate } from './schema';
import {
  ENTRY_COLUMNS,
  loadWorkout,
  mapExercise,
  mapSet,
  SET_COLUMNS,
  workoutPayload,
  type ExerciseRow,
  type SetView,
  type WorkoutView,
} from './workouts';

import { loadRoutines, routinePayload, type RoutineItemInput, type RoutineView } from './routines';
import { earliestFinishedDate, loadProgressWorkouts } from './progress';
import { cleanSchedule, goalPayload, goalSets, listBodyweight, listGoals, settingsPayloadFromRow, type BodyweightReading, type Goal, type SettingsRowFull } from './p5';
import type { PWorkout } from '../domain/progress';
import { exerciseHistory, listHistory, type ExerciseSession, type HistoryCursor, type HistoryFilters, type HistoryRow } from './history';

export type { EntryView, SetView, WorkoutView } from './workouts';
export type { RoutineItemInput, RoutineItemView, RoutineView } from './routines';

export type PreviousPerformance = { workoutId: string; date: string; sets: SetView[] };

type UndoSnapshot =
  | { kind: 'set'; workoutId: string; row: Record<string, SqlValue> }
  | { kind: 'entry'; workoutId: string; row: Record<string, SqlValue>; sets: Record<string, SqlValue>[] };

export type RepositoryErrorCode =
  | 'VALIDATION'
  | 'ACTIVE_EXISTS'
  | 'NOTHING_RECORDED'
  | 'LAST_SET'
  | 'NEEDS_CONFIRMATION'
  | 'DUPLICATE_NAME'
  | 'NOT_FOUND'
  | 'STORAGE';

export class RepositoryError extends Error {
  constructor(
    public readonly code: RepositoryErrorCode,
    message: string,
    public readonly field?: string,
    public readonly detail?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'RepositoryError';
  }
}

export type RepositoryDeps = {
  now: () => number;
  uuid: () => string;
  timezone: () => string;
  emit: (scopes: ChangeScope[]) => void;
};

const TEXT_SCALES: readonly TextScale[] = [100, 125, 150, 175, 200];


export class Repository {
  private constructor(
    protected readonly db: SqlDriver,
    protected readonly deps: RepositoryDeps,
    readonly ownerId: string,
  ) {}

  /** Opens the database: migrate, seed the catalog if its revision changed, read the owner. */
  static async open(db: SqlDriver, deps: RepositoryDeps, catalog: CatalogFile): Promise<Repository> {
    await migrate(db);
    await seedCatalog(db, catalog);
    const profile = await db.get<{ owner_id: string }>('SELECT owner_id FROM profile');
    if (!profile) throw new RepositoryError('NOT_FOUND', 'Profile missing after migration.');
    return new Repository(db, deps, profile.owner_id);
  }

  /**
   * Runs a mutation in one transaction. A storage failure becomes `STORAGE` so the caller keeps
   * the user's values (FR-012); domain errors pass through unchanged.
   */
  protected async mutate<T>(scopes: ChangeScope[], fn: (tx: SqlDriver) => Promise<T>): Promise<T> {
    let result: T;
    try {
      result = await this.db.transaction(fn);
    } catch (e) {
      if (e instanceof RepositoryError) throw e;
      throw new RepositoryError('STORAGE', 'Not saved. Your values are still here; try again.', undefined, {
        cause: e instanceof Error ? e.message : String(e),
      });
    }
    this.deps.emit(scopes);
    return result;
  }

  async getSettings(): Promise<Settings> {
    const r = await this.db.get<SettingsRowFull>('SELECT * FROM settings WHERE owner_id = ?', [this.ownerId]);
    if (!r) throw new RepositoryError('NOT_FOUND', 'Settings missing.');
    const p = settingsPayloadFromRow(r);
    return { ...p, textScale: p.textScale as TextScale, bodyweightTarget: p.bodyweightTarget ? { ...p.bodyweightTarget, date: p.bodyweightTarget.date ?? null } : null };
  }

  /** FR-026, FR-028, FR-030, FR-032; P5 FR-504, FR-509, FR-510. The unit must be chosen first. */
  async updateSettings(patch: Partial<Settings>): Promise<Settings> {
    const next = { ...(await this.getSettings()), ...patch };
    if (!next.unit) throw new RepositoryError('VALIDATION', 'Choose kg or lb first.', 'unit');
    if (next.unit !== 'kg' && next.unit !== 'lb') throw new RepositoryError('VALIDATION', 'Choose kg or lb.', 'unit');
    if (!TEXT_SCALES.includes(next.textScale)) {
      throw new RepositoryError('VALIDATION', 'Text size must be 100, 125, 150, 175 or 200 %.', 'textScale');
    }
    if (next.bodyFigure !== 'male' && next.bodyFigure !== 'female') throw new RepositoryError('VALIDATION', 'Choose male or female.', 'bodyFigure');
    const rest = validateDefaultRest(next.defaultRestSeconds);
    if (!rest.ok) throw new RepositoryError('VALIDATION', rest.message, rest.field);
    const t = next.bodyweightTarget;
    if (t && (!Number.isInteger(t.loadTenths) || t.loadTenths < 1 || t.loadTenths > 9999 || (t.unit !== 'kg' && t.unit !== 'lb'))) {
      throw new RepositoryError('VALIDATION', 'Target weight must be between 0.1 and 999.9.', 'bodyweightTarget');
    }
    if (t?.date && !isValidDateString(t.date)) throw new RepositoryError('VALIDATION', 'Choose a valid target date.', 'bodyweightTarget');
    const rem = next.reminders;
    if (!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(rem.time)) throw new RepositoryError('VALIDATION', 'Choose a time of day.', 'reminders');
    const days = [...new Set(rem.weekdays)].filter((d) => Number.isInteger(d) && d >= 1 && d <= 7).sort((a, b) => a - b);
    const schedule = cleanSchedule(next.schedule);
    if (Object.keys(schedule).length !== Object.keys(next.schedule ?? {}).length) {
      throw new RepositoryError('VALIDATION', 'Each day must be Sunday to Saturday with one routine.', 'schedule');
    }
    if (patch.schedule) {
      const known = new Set((await loadRoutines(this.db, this.ownerId)).map((r) => r.id));
      if (Object.values(schedule).some((id) => !known.has(id!))) throw new RepositoryError('VALIDATION', 'That routine no longer exists.', 'schedule');
    }

    await this.mutate(['settings'], async (tx) => {
      await tx.run(
        `UPDATE settings SET unit = ?, show_equivalent = ?, text_scale = ?, default_rest_s = ?, body_figure = ?, bw_target_tenths = ?, bw_target_unit = ?,
           bw_target_date = ?, reminders_enabled = ?, reminder_days = ?, reminder_time = ?, rest_alert = ?, schedule = ? WHERE owner_id = ?`,
        [
          next.unit, next.showEquivalent ? 1 : 0, next.textScale, next.defaultRestSeconds, next.bodyFigure, t?.loadTenths ?? null, t?.unit ?? null,
          t?.date ?? null, rem.enabled ? 1 : 0, JSON.stringify(days), rem.time, next.restAlert ? 1 : 0, JSON.stringify(schedule), this.ownerId,
        ],
      );
      const row = await tx.get<SettingsRowFull>('SELECT * FROM settings WHERE owner_id = ?', [this.ownerId]);
      await appendOperation(tx, this.deps, {
        ownerId: this.ownerId,
        aggregateType: 'settings',
        aggregateId: this.ownerId,
        baseRevision: 0,
        payload: settingsPayloadFromRow(row!),
      });
    });
    return { ...next, reminders: { ...rem, weekdays: days }, schedule };
  }

  // ---------------------------------------------------------------------------------------
  // P5 goals (TR-09) and bodyweight (TR-11). Each write is one transaction plus an outbox row.

  listGoals(): Promise<Goal[]> {
    return listGoals(this.db, this.ownerId);
  }

  /** FR-506–FR-508: CSV file contents for the chosen period and files (written and shared by the screen). */
  buildExport(choice: ExportChoice, display: Unit, today: string): Promise<ExportFile[]> {
    return buildExport(this.db, this.ownerId, choice, display, today);
  }

  /** FR-502: every goal with its best qualifying set and progress, recomputed on each read. */
  async goalProgress(): Promise<(Goal & { status: GoalStatus })[]> {
    const today = todayLocal(new Date(this.deps.now()));
    const goals = await listGoals(this.db, this.ownerId);
    return Promise.all(goals.map(async (g) => ({ ...g, status: evaluateGoal(g, await goalSets(this.db, this.ownerId, g.exerciseId), today) })));
  }

  async saveGoal(input: { id?: string; exerciseId: string; targetLoadTenths: number; targetUnit: Unit; minReps: number; deadline: string | null }): Promise<string> {
    const ex = await this.db.get<{ logging_type: LoggingType }>('SELECT logging_type FROM exercise WHERE id = ? AND (custom = 0 OR owner_id = ?)', [input.exerciseId, this.ownerId]);
    if (!ex) throw new RepositoryError('NOT_FOUND', 'Choose an exercise.', 'exerciseId');
    if (ex.logging_type !== 'weight_reps') throw new RepositoryError('VALIDATION', 'Goals are for weighted exercises.', 'exerciseId');
    if (!Number.isInteger(input.targetLoadTenths) || input.targetLoadTenths < 1 || input.targetLoadTenths > 9999) {
      throw new RepositoryError('VALIDATION', 'Target load must be between 0.1 and 999.9.', 'targetLoadTenths');
    }
    if (input.targetUnit !== 'kg' && input.targetUnit !== 'lb') throw new RepositoryError('VALIDATION', 'Choose kg or lb.', 'targetUnit');
    if (!Number.isInteger(input.minReps) || input.minReps < 1 || input.minReps > 999) throw new RepositoryError('VALIDATION', 'Reps must be between 1 and 999.', 'minReps');
    if (input.deadline && !isValidDateString(input.deadline)) throw new RepositoryError('VALIDATION', 'Choose a valid deadline.', 'deadline');
    const id = input.id ?? this.deps.uuid();
    await this.mutate(['goals'], async (tx) => {
      const cur = input.id ? await tx.get<{ revision: number }>('SELECT revision FROM goal WHERE id = ? AND owner_id = ?', [id, this.ownerId]) : null;
      if (input.id && !cur) throw new RepositoryError('NOT_FOUND', 'Goal not found.');
      if (cur) {
        await tx.run('UPDATE goal SET exercise_id = ?, target_load_tenths = ?, target_unit = ?, min_reps = ?, deadline = ? WHERE id = ?', [
          input.exerciseId, input.targetLoadTenths, input.targetUnit, input.minReps, input.deadline, id,
        ]);
      } else {
        await tx.run('INSERT INTO goal (id, owner_id, exercise_id, target_load_tenths, target_unit, min_reps, deadline, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [
          id, this.ownerId, input.exerciseId, input.targetLoadTenths, input.targetUnit, input.minReps, input.deadline, this.deps.now(),
        ]);
      }
      await appendOperation(tx, this.deps, {
        ownerId: this.ownerId, aggregateType: 'goal', aggregateId: id, baseRevision: cur?.revision ?? 0,
        payload: goalPayload({ exercise_id: input.exerciseId, target_load_tenths: input.targetLoadTenths, target_unit: input.targetUnit, min_reps: input.minReps, deadline: input.deadline }),
      });
    });
    return id;
  }

  async deleteGoal(id: string): Promise<void> {
    await this.mutate(['goals'], async (tx) => {
      const cur = await tx.get<{ revision: number }>('SELECT revision FROM goal WHERE id = ? AND owner_id = ?', [id, this.ownerId]);
      if (!cur) return;
      await tx.run('DELETE FROM goal WHERE id = ?', [id]);
      await appendOperation(tx, this.deps, { ownerId: this.ownerId, aggregateType: 'goal', aggregateId: id, baseRevision: cur.revision, payload: { deleted: true } });
    });
  }

  listBodyweight(): Promise<BodyweightReading[]> {
    return listBodyweight(this.db, this.ownerId);
  }

  async saveBodyweight(input: { id?: string; date: string; loadTenths: number; unit: Unit }): Promise<string> {
    if (!isValidDateString(input.date)) throw new RepositoryError('VALIDATION', 'Choose a valid date.', 'date');
    if (isFutureDate(input.date, todayLocal(new Date(this.deps.now())))) throw new RepositoryError('VALIDATION', 'Readings cannot be in the future.', 'date');
    if (!Number.isInteger(input.loadTenths) || input.loadTenths < 1 || input.loadTenths > 9999) throw new RepositoryError('VALIDATION', 'Weight must be between 0.1 and 999.9.', 'loadTenths');
    if (input.unit !== 'kg' && input.unit !== 'lb') throw new RepositoryError('VALIDATION', 'Choose kg or lb.', 'unit');
    const id = input.id ?? this.deps.uuid();
    await this.mutate(['bodyweight'], async (tx) => {
      const cur = input.id ? await tx.get<{ revision: number }>('SELECT revision FROM bodyweight WHERE id = ? AND owner_id = ?', [id, this.ownerId]) : null;
      if (input.id && !cur) throw new RepositoryError('NOT_FOUND', 'Reading not found.');
      if (cur) await tx.run('UPDATE bodyweight SET reading_date = ?, load_tenths = ?, unit = ? WHERE id = ?', [input.date, input.loadTenths, input.unit, id]);
      else {
        await tx.run('INSERT INTO bodyweight (id, owner_id, reading_date, load_tenths, unit, created_at) VALUES (?, ?, ?, ?, ?, ?)', [
          id, this.ownerId, input.date, input.loadTenths, input.unit, this.deps.now(),
        ]);
      }
      await appendOperation(tx, this.deps, {
        ownerId: this.ownerId, aggregateType: 'bodyweight', aggregateId: id, baseRevision: cur?.revision ?? 0,
        payload: { date: input.date, loadTenths: input.loadTenths, unit: input.unit },
      });
    });
    return id;
  }

  async deleteBodyweight(id: string): Promise<void> {
    await this.mutate(['bodyweight'], async (tx) => {
      const cur = await tx.get<{ revision: number }>('SELECT revision FROM bodyweight WHERE id = ? AND owner_id = ?', [id, this.ownerId]);
      if (!cur) return;
      await tx.run('DELETE FROM bodyweight WHERE id = ?', [id]);
      await appendOperation(tx, this.deps, { ownerId: this.ownerId, aggregateType: 'bodyweight', aggregateId: id, baseRevision: cur.revision, payload: { deleted: true } });
    });
  }

  /** Pending changes waiting for the P2 uploader, oldest first. */
  pendingOperations(): Promise<OutboxOperation[]> {
    return listOperations(this.db, this.ownerId);
  }

  // ---------------------------------------------------------------------------------------
  // Workouts (User Story 1). Each mutation writes the workout snapshot to the outbox in the
  // same transaction (FR-013) and clears the undo snapshot unless it is itself a delete.

  private today(): string {
    return todayLocal(new Date(this.deps.now()));
  }

  private async requireWorkout(db: SqlDriver, id: string): Promise<WorkoutView> {
    const w = await loadWorkout(db, id);
    if (!w) throw new RepositoryError('NOT_FOUND', 'That workout no longer exists.');
    return w;
  }

  /** Writes the workout's current snapshot to the outbox and returns it. */
  private async queueWorkout(tx: SqlDriver, workoutId: string): Promise<WorkoutView> {
    const w = await this.requireWorkout(tx, workoutId);
    await appendOperation(tx, this.deps, {
      ownerId: this.ownerId,
      aggregateType: 'workout',
      aggregateId: w.id,
      baseRevision: w.revision,
      payload: workoutPayload(w),
    });
    return w;
  }

  private clearUndoIn(tx: SqlDriver) {
    return tx.run('UPDATE device_state SET undo_snapshot = NULL WHERE id = 1');
  }

  /**
   * The entry's workout context. Recording, editing and removing work on finished workouts too
   * (P3 FR-304, research R25); skip, undo and the unit switch stay active-only.
   */
  private async entryContext(db: SqlDriver, entryId: string, opts: { requireActive?: boolean } = {}) {
    const row = await db.get<{ workout_id: string; unit: Unit; state: string; logging_type: Exercise['loggingType']; exercise_id: string }>(
      `SELECT e.workout_id, e.unit, w.state, x.logging_type, e.exercise_id
         FROM entry e JOIN workout w ON w.id = e.workout_id JOIN exercise x ON x.id = e.exercise_id
        WHERE e.id = ?`,
      [entryId],
    );
    if (!row) throw new RepositoryError('NOT_FOUND', 'That exercise is no longer in the workout.');
    if (opts.requireActive && row.state !== 'active') throw new RepositoryError('VALIDATION', 'This workout is already finished.', 'workout');
    return row;
  }

  private scopesFor(state: string, extra: ChangeScope[] = []): ChangeScope[] {
    return state === 'active' ? ['activeWorkout', ...extra] : ['finishedWorkouts', 'exercises'];
  }

  /** P3 FR-305: a finished workout keeps at least one done set. */
  private async assertKeepsADoneSet(db: SqlDriver, workoutId: string, removing: { setId?: string; entryId?: string }) {
    const r = await db.get<{ n: number }>(
      `SELECT COUNT(*) AS n FROM set_row s JOIN entry e ON e.id = s.entry_id
        WHERE e.workout_id = ? AND s.state = 'done' AND s.phase = 'working' AND s.id IS NOT ? AND e.id IS NOT ?`,
      [workoutId, removing.setId ?? null, removing.entryId ?? null],
    );
    if ((r?.n ?? 0) === 0) {
      throw new RepositoryError('LAST_SET', 'A finished workout needs at least one recorded set. Delete the workout instead.');
    }
  }

  private checkActuals(type: Exercise['loggingType'], a: Actuals, entryUnit: Unit) {
    const unit = type === 'weight_reps' ? (a.unit ?? entryUnit) : null;
    const normalized: Actuals = {
      loadTenths: type === 'weight_reps' ? (a.loadTenths ?? null) : null,
      unit,
      reps: type === 'seconds' ? null : (a.reps ?? null),
      seconds: type === 'seconds' ? (a.seconds ?? null) : null,
      rir: a.rir ?? null,
    };
    const v = validateActual(type, normalized);
    if (!v.ok) throw new RepositoryError('VALIDATION', v.message, v.field);
    return normalized;
  }

  /** FR-001, FR-002, FR-011. */
  async startWorkout(opts: { date?: string } = {}): Promise<WorkoutView> {
    const today = this.today();
    const date = opts.date ?? today;
    if (!isValidDateString(date)) throw new RepositoryError('VALIDATION', 'Choose a valid date.', 'date');
    if (isFutureDate(date, today)) throw new RepositoryError('VALIDATION', 'Workouts cannot be dated in the future.', 'date');
    const active = await this.db.get<{ id: string }>("SELECT id FROM workout WHERE owner_id = ? AND state = 'active'", [this.ownerId]);
    if (active) throw new RepositoryError('ACTIVE_EXISTS', 'Finish or discard the unfinished workout first.', undefined, { workoutId: active.id });
    const id = this.deps.uuid();
    return this.mutate(['activeWorkout'], async (tx) => {
      await tx.run(
        "INSERT INTO workout (id, owner_id, workout_date, state, started_at, revision) VALUES (?, ?, ?, 'active', ?, 0)",
        [id, this.ownerId, date, date === today ? this.deps.now() : null],
      );
      await this.clearUndoIn(tx);
      return this.queueWorkout(tx, id);
    });
  }

  async getActiveWorkout(): Promise<WorkoutView | null> {
    const row = await this.db.get<{ id: string }>("SELECT id FROM workout WHERE owner_id = ? AND state = 'active'", [this.ownerId]);
    return row ? loadWorkout(this.db, row.id) : null;
  }

  async getWorkout(id: string): Promise<WorkoutView> {
    return this.requireWorkout(this.db, id);
  }

  /** FR-001: appends an exercise; FR-018 recent list. */
  async addEntry(workoutId: string, exerciseId: string): Promise<WorkoutView> {
    const settings = await this.getSettings();
    const state = (await this.db.get<{ state: string }>('SELECT state FROM workout WHERE id = ?', [workoutId]))?.state ?? 'active';
    return this.mutate(this.scopesFor(state, ['exercises']), async (tx) => {
      const w = await this.requireWorkout(tx, workoutId);
      const ex = await tx.get<{ id: string }>('SELECT id FROM exercise WHERE id = ? AND archived = 0 AND (custom = 0 OR owner_id = ?)', [exerciseId, this.ownerId]);
      if (!ex) throw new RepositoryError('NOT_FOUND', 'That exercise is not in the library.');
      await tx.run('INSERT INTO entry (id, workout_id, exercise_id, position, unit) VALUES (?, ?, ?, ?, ?)', [
        this.deps.uuid(),
        workoutId,
        exerciseId,
        w.entries.length + 1,
        settings.unit ?? 'kg',
      ]);
      await tx.run('UPDATE exercise SET last_used_at = ? WHERE id = ?', [this.deps.now(), exerciseId]);
      await this.clearUndoIn(tx);
      return this.queueWorkout(tx, workoutId);
    });
  }

  /** P5 FR-512, TR-04: adds a pending warm-up row before the entry's working rows. */
  async addWarmupSet(entryId: string): Promise<WorkoutView> {
    const ctx = await this.entryContext(this.db, entryId);
    return this.mutate(this.scopesFor(ctx.state, []), async (tx) => {
      const last = await tx.get<{ p: number | null }>("SELECT MAX(position) AS p FROM set_row WHERE entry_id = ? AND phase = 'warmup'", [entryId]);
      const at = (last?.p ?? 0) + 1;
      await tx.run('UPDATE set_row SET position = position + 1 WHERE entry_id = ? AND position >= ?', [entryId, at]);
      await tx.run("INSERT INTO set_row (id, entry_id, position, phase, state) VALUES (?, ?, ?, 'warmup', 'pending')", [this.deps.uuid(), entryId, at]);
      await this.clearUndoIn(tx);
      return this.queueWorkout(tx, ctx.workout_id);
    });
  }

  /**
   * Records a set (FR-003–FR-005, FR-012). `setId` null appends a new done row; otherwise a
   * pending row becomes done.
   */
  async recordSet(entryId: string, setId: string | null, actuals: Actuals): Promise<WorkoutView> {
    const ctx = await this.entryContext(this.db, entryId);
    const a = this.checkActuals(ctx.logging_type, actuals, ctx.unit);
    const now = this.deps.now();
    const finished = ctx.state !== 'active';
    return this.mutate(this.scopesFor(ctx.state, ['rest']), async (tx) => {
      // P5 FR-512: a warm-up row is recorded like any set but never starts rest.
      const warmup = setId ? (await tx.get<{ phase: string }>('SELECT phase FROM set_row WHERE id = ?', [setId]))?.phase === 'warmup' : false;
      if (setId) {
        const r = await tx.run(
          `UPDATE set_row SET state = 'done', actual_load_tenths = ?, actual_unit = ?, actual_reps = ?, actual_seconds = ?,
             actual_rir = ?, completed_at = ? WHERE id = ? AND entry_id = ? AND state = 'pending'`,
          [a.loadTenths ?? null, a.unit ?? null, a.reps ?? null, a.seconds ?? null, a.rir ?? null, now, setId, entryId],
        );
        if (r.changes !== 1) throw new RepositoryError('NOT_FOUND', 'That set is no longer waiting to be recorded.');
      } else {
        const max = await tx.get<{ p: number | null }>('SELECT MAX(position) AS p FROM set_row WHERE entry_id = ?', [entryId]);
        await tx.run(
          `INSERT INTO set_row (id, entry_id, position, phase, state, actual_load_tenths, actual_unit, actual_reps, actual_seconds, actual_rir, completed_at)
           VALUES (?, ?, ?, 'working', 'done', ?, ?, ?, ?, ?, ?)`,
          [this.deps.uuid(), entryId, (max?.p ?? 0) + 1, a.loadTenths ?? null, a.unit ?? null, a.reps ?? null, a.seconds ?? null, a.rir ?? null, now],
        );
      }
      // CONTRACTS: ever_used is set in the completion transaction; it locks a custom exercise's type.
      await tx.run('UPDATE exercise SET ever_used = 1 WHERE id = ?', [ctx.exercise_id]);
      if (finished) return this.queueWorkout(tx, ctx.workout_id); // corrections never start rest
      await tx.run('UPDATE workout SET last_set_at = ? WHERE id = ?', [now, ctx.workout_id]);
      await this.clearUndoIn(tx);
      const view = await this.queueWorkout(tx, ctx.workout_id);
      if (!warmup) await this.startRestAfter(tx, view, entryId, now);
      return view;
    });
  }

  /**
   * FR-026: after a working set, start the single countdown when another working set remains.
   * In a planned workout that means a pending row is left; in an ad hoc workout the next set is
   * unknown, so rest always starts (research R8). The entry's rule decides the length.
   */
  private async startRestAfter(tx: SqlDriver, w: WorkoutView, entryId: string, now: number) {
    const entry = w.entries.find((e) => e.id === entryId);
    const recorded = entry?.sets.filter((s) => s.state === 'done' && s.phase === 'working').sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0))[0];
    const planned = w.entries.some((e) => e.planned);
    const anotherRemains = planned ? w.entries.some((e) => e.sets.some((s) => s.state === 'pending' && s.phase === 'working')) : true;
    let seconds: number | null = null;
    if (entry && recorded && anotherRemains && entry.restMode !== 'off') {
      seconds = entry.restMode === 'custom' && entry.restSeconds ? entry.restSeconds : (await this.getSettingsIn(tx)).defaultRestSeconds;
    }
    const rest = seconds && recorded ? startRest(recorded.id, seconds, now) : null;
    await this.writeRest(tx, rest);
  }

  private async getSettingsIn(db: SqlDriver) {
    const r = await db.get<{ default_rest_s: number }>('SELECT default_rest_s FROM settings WHERE owner_id = ?', [this.ownerId]);
    return { defaultRestSeconds: r?.default_rest_s ?? 120 };
  }

  private writeRest(db: SqlDriver, rest: RestState | null) {
    return db.run('UPDATE device_state SET rest_set_id = ?, rest_deadline_at = ?, rest_remaining_ms = ? WHERE id = 1', [
      rest?.setId ?? null,
      rest?.deadlineAt ?? null,
      rest?.remainingMs ?? null,
    ]);
  }

  /** FR-027: the current countdown, or null. Device state only. */
  async getRestState(): Promise<RestState | null> {
    const r = await this.db.get<{ rest_set_id: string | null; rest_deadline_at: number | null; rest_remaining_ms: number | null }>(
      'SELECT rest_set_id, rest_deadline_at, rest_remaining_ms FROM device_state WHERE id = 1',
    );
    if (!r?.rest_set_id) return null;
    return { setId: r.rest_set_id, deadlineAt: r.rest_deadline_at, remainingMs: r.rest_remaining_ms };
  }

  /** FR-027: pause, resume, +30 s or skip. Device state only: no pending change is written. */
  async restControl(action: 'pause' | 'resume' | 'add30' | 'skip'): Promise<RestState | null> {
    const current = await this.getRestState();
    if (!current) return null;
    const now = this.deps.now();
    const next =
      action === 'skip' ? null : action === 'pause' ? pauseRest(current, now) : action === 'resume' ? resumeRest(current, now) : addTime(current, 30_000, now);
    await this.writeRest(this.db, next);
    this.deps.emit(['rest']);
    return next;
  }

  /** FR-008: correct a recorded set with the same validation. */
  async editSet(setId: string, actuals: Actuals): Promise<WorkoutView> {
    const row = await this.db.get<{ entry_id: string; state: string }>('SELECT entry_id, state FROM set_row WHERE id = ?', [setId]);
    if (!row) throw new RepositoryError('NOT_FOUND', 'That set no longer exists.');
    if (row.state !== 'done') throw new RepositoryError('VALIDATION', 'Only recorded sets can be edited.', 'state');
    const ctx = await this.entryContext(this.db, row.entry_id);
    const a = this.checkActuals(ctx.logging_type, actuals, ctx.unit);
    return this.mutate(this.scopesFor(ctx.state), async (tx) => {
      await tx.run(
        'UPDATE set_row SET actual_load_tenths = ?, actual_unit = ?, actual_reps = ?, actual_seconds = ?, actual_rir = ? WHERE id = ?',
        [a.loadTenths ?? null, a.unit ?? null, a.reps ?? null, a.seconds ?? null, a.rir ?? null, setId],
      );
      await this.clearUndoIn(tx);
      return this.queueWorkout(tx, ctx.workout_id);
    });
  }

  /** FR-008: delete a set, renumber the rest, keep an undo snapshot. */
  async deleteSet(setId: string): Promise<WorkoutView> {
    // Deleting the set that started the countdown also clears it (same rule as undo).
    const row = await this.db.get<Record<string, SqlValue>>(`SELECT ${SET_COLUMNS.join(', ')} FROM set_row WHERE id = ?`, [setId]);
    if (!row) throw new RepositoryError('NOT_FOUND', 'That set no longer exists.');
    const ctx = await this.entryContext(this.db, row.entry_id as string);
    const snapshot: UndoSnapshot = { kind: 'set', workoutId: ctx.workout_id, row };
    const finished = ctx.state !== 'active';
    if (finished) await this.assertKeepsADoneSet(this.db, ctx.workout_id, { setId });
    return this.mutate(this.scopesFor(ctx.state, ['rest']), async (tx) => {
      await tx.run('DELETE FROM set_row WHERE id = ?', [setId]);
      await tx.run('UPDATE device_state SET rest_set_id = NULL, rest_deadline_at = NULL, rest_remaining_ms = NULL WHERE id = 1 AND rest_set_id = ?', [setId]);
      await tx.run('UPDATE set_row SET position = position - 1 WHERE entry_id = ? AND position > ?', [row.entry_id, row.position]);
      if (!finished) await tx.run('UPDATE device_state SET undo_snapshot = ? WHERE id = 1', [JSON.stringify(snapshot)]);
      return this.queueWorkout(tx, ctx.workout_id);
    });
  }

  /** FR-008: remove an exercise and its sets, keep an undo snapshot. */
  async deleteEntry(entryId: string): Promise<WorkoutView> {
    const row = await this.db.get<Record<string, SqlValue>>(`SELECT ${ENTRY_COLUMNS.join(', ')} FROM entry WHERE id = ?`, [entryId]);
    if (!row) throw new RepositoryError('NOT_FOUND', 'That exercise is no longer in the workout.');
    const ctx = await this.entryContext(this.db, entryId);
    const finished = ctx.state !== 'active';
    if (finished) await this.assertKeepsADoneSet(this.db, ctx.workout_id, { entryId });
    const sets = await this.db.all<Record<string, SqlValue>>(`SELECT ${SET_COLUMNS.join(', ')} FROM set_row WHERE entry_id = ? ORDER BY position`, [entryId]);
    const snapshot: UndoSnapshot = { kind: 'entry', workoutId: row.workout_id as string, row, sets };
    return this.mutate(this.scopesFor(ctx.state), async (tx) => {
      await tx.run('DELETE FROM set_row WHERE entry_id = ?', [entryId]);
      await tx.run('DELETE FROM entry WHERE id = ?', [entryId]);
      await tx.run('UPDATE entry SET position = position - 1 WHERE workout_id = ? AND position > ?', [row.workout_id, row.position]);
      if (!finished) await tx.run('UPDATE device_state SET undo_snapshot = ? WHERE id = 1', [JSON.stringify(snapshot)]);
      return this.queueWorkout(tx, row.workout_id as string);
    });
  }

  /** FR-031: unit for this entry's later rows; recorded sets keep their own unit. */
  async setEntryUnit(entryId: string, unit: Unit): Promise<WorkoutView> {
    if (unit !== 'kg' && unit !== 'lb') throw new RepositoryError('VALIDATION', 'Choose kg or lb.', 'unit');
    const ctx = await this.entryContext(this.db, entryId, { requireActive: true });
    if (ctx.unit === unit) return this.requireWorkout(this.db, ctx.workout_id);
    return this.mutate(['activeWorkout'], async (tx) => {
      await tx.run('UPDATE entry SET unit = ? WHERE id = ?', [unit, entryId]);
      return this.queueWorkout(tx, ctx.workout_id);
    });
  }

  async canUndo(): Promise<boolean> {
    const r = await this.db.get<{ undo_snapshot: string | null }>('SELECT undo_snapshot FROM device_state WHERE id = 1');
    return !!r?.undo_snapshot;
  }

  /** Leaving the workout screen ends the undo window (FR-008). Device state only. */
  async clearUndo(): Promise<void> {
    await this.db.run('UPDATE device_state SET undo_snapshot = NULL WHERE id = 1');
  }

  /** FR-008: restores the last deleted set or entry in place. */
  async undoDelete(): Promise<WorkoutView> {
    const r = await this.db.get<{ undo_snapshot: string | null }>('SELECT undo_snapshot FROM device_state WHERE id = 1');
    if (!r?.undo_snapshot) throw new RepositoryError('NOT_FOUND', 'Nothing to undo.');
    const snap = JSON.parse(r.undo_snapshot) as UndoSnapshot;
    const insert = (table: string, row: Record<string, SqlValue>) => {
      const cols = Object.keys(row);
      return [`INSERT INTO ${table} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`, cols.map((c) => row[c])] as const;
    };
    return this.mutate(['activeWorkout'], async (tx) => {
      if (snap.kind === 'set') {
        await tx.run('UPDATE set_row SET position = position + 1 WHERE entry_id = ? AND position >= ?', [snap.row.entry_id, snap.row.position]);
        await tx.run(...insert('set_row', snap.row));
      } else {
        await tx.run('UPDATE entry SET position = position + 1 WHERE workout_id = ? AND position >= ?', [snap.row.workout_id, snap.row.position]);
        await tx.run(...insert('entry', snap.row));
        for (const s of snap.sets) await tx.run(...insert('set_row', s));
      }
      await this.clearUndoIn(tx);
      return this.queueWorkout(tx, snap.workoutId);
    });
  }

  /**
   * FR-009, FR-010, FR-014, FR-024. Ad hoc: at least one recorded set; empty ad hoc entries are
   * dropped. Planned rows still pending need `confirmSkips` and become skipped. `finishNow`
   * (resume prompt) ends the duration at the last recorded set.
   */
  async finishWorkout(
    workoutId: string,
    opts: { confirmSkips?: boolean; finishNow?: boolean } = {},
  ): Promise<{ workout: WorkoutView; droppedEntries: string[]; skippedCount: number }> {
    const w = await this.requireWorkout(this.db, workoutId);
    if (w.state !== 'active') throw new RepositoryError('VALIDATION', 'This workout is already finished.', 'workout');
    // P5: warm-ups alone do not make a workout (a finished workout keeps a working set, R43).
    const done = w.entries.reduce((n, e) => n + e.sets.filter((s) => s.state === 'done' && s.phase === 'working').length, 0);
    if (done === 0) throw new RepositoryError('NOTHING_RECORDED', 'Record at least one working set, or discard the workout.');
    const pending = w.entries.reduce((n, e) => n + e.sets.filter((s) => s.state === 'pending').length, 0);
    if (pending > 0 && !opts.confirmSkips) {
      throw new RepositoryError('NEEDS_CONFIRMATION', `${pending} planned sets will be saved as skipped.`, undefined, { pending });
    }
    const dropped = w.entries.filter((e) => !e.planned && !e.sets.some((s) => s.state === 'done'));
    const finishedAt = w.startedAt == null ? null : opts.finishNow ? (w.lastSetAt ?? w.startedAt) : this.deps.now();
    const workout = await this.mutate(['activeWorkout', 'finishedWorkouts', 'rest'], async (tx) => {
      await tx.run("UPDATE set_row SET state = 'skipped' WHERE state = 'pending' AND entry_id IN (SELECT id FROM entry WHERE workout_id = ?)", [workoutId]);
      for (const e of dropped) await tx.run('DELETE FROM entry WHERE id = ?', [e.id]);
      const remaining = await tx.all<{ id: string }>('SELECT id FROM entry WHERE workout_id = ? ORDER BY position', [workoutId]);
      for (let i = 0; i < remaining.length; i++) await tx.run('UPDATE entry SET position = ? WHERE id = ?', [i + 1, remaining[i].id]);
      await tx.run("UPDATE workout SET state = 'finished', finished_at = ? WHERE id = ?", [finishedAt, workoutId]);
      await tx.run('UPDATE device_state SET undo_snapshot = NULL, rest_set_id = NULL, rest_deadline_at = NULL, rest_remaining_ms = NULL WHERE id = 1');
      return this.queueWorkout(tx, workoutId);
    });
    return { workout, droppedEntries: dropped.map((e) => e.exercise.name), skippedCount: pending };
  }

  /** FR-015: removes an unfinished workout; a tombstone is queued for sync. */
  async discardWorkout(workoutId: string): Promise<void> {
    const w = await this.requireWorkout(this.db, workoutId);
    await this.mutate(['activeWorkout', 'rest'], async (tx) => {
      await tx.run('DELETE FROM workout WHERE id = ?', [workoutId]);
      await tx.run('UPDATE device_state SET undo_snapshot = NULL, rest_set_id = NULL, rest_deadline_at = NULL, rest_remaining_ms = NULL WHERE id = 1');
      await appendOperation(tx, this.deps, {
        ownerId: this.ownerId,
        aggregateType: 'workout',
        aggregateId: workoutId,
        baseRevision: w.revision,
        payload: { deleted: true },
      });
    });
  }

  /** FR-007: the most recent finished workout with done sets of this exercise. */
  async previousPerformance(exerciseId: string, excludeWorkoutId?: string): Promise<PreviousPerformance | null> {
    const w = await this.db.get<{ id: string; workout_date: string }>(
      `SELECT w.id, w.workout_date FROM workout w
        WHERE w.owner_id = ? AND w.state = 'finished' AND w.id IS NOT ?
          AND EXISTS (SELECT 1 FROM entry e JOIN set_row s ON s.entry_id = e.id
                       WHERE e.workout_id = w.id AND e.exercise_id = ? AND s.state = 'done' AND s.phase = 'working')
        ORDER BY w.workout_date DESC, w.finished_at DESC LIMIT 1`,
      [this.ownerId, excludeWorkoutId ?? null, exerciseId],
    );
    if (!w) return null;
    const sets = await this.db.all<Parameters<typeof mapSet>[0]>(
      `SELECT s.*, s.entry_id FROM set_row s JOIN entry e ON e.id = s.entry_id
        WHERE e.workout_id = ? AND e.exercise_id = ? AND s.state = 'done' AND s.phase = 'working' ORDER BY e.position, s.position`,
      [w.id, exerciseId],
    );
    return { workoutId: w.id, date: w.workout_date, sets: sets.map(mapSet) };
  }

  /** FR-006: suggestion for the next ad hoc row of an entry. */
  async suggestSet(entryId: string): Promise<Prefill> {
    const ctx = await this.db.get<{ workout_id: string; exercise_id: string; unit: Unit; logging_type: Exercise['loggingType'] }>(
      'SELECT e.workout_id, e.exercise_id, e.unit, x.logging_type FROM entry e JOIN exercise x ON x.id = e.exercise_id WHERE e.id = ?',
      [entryId],
    );
    if (!ctx) throw new RepositoryError('NOT_FOUND', 'That exercise is no longer in the workout.');
    const entrySets = (await this.db.all<Parameters<typeof mapSet>[0]>('SELECT * FROM set_row WHERE entry_id = ? ORDER BY position', [entryId])).map(mapSet);
    const prev = await this.previousPerformance(ctx.exercise_id, ctx.workout_id);
    return prefillAdHoc({
      loggingType: ctx.logging_type,
      entryUnit: ctx.unit,
      entrySets,
      latestPrevious: prev ? prev.sets[prev.sets.length - 1] : null,
    });
  }

  /** FR-018, P3 FR-314: catalog plus this owner's custom exercises; archived hidden unless asked. */
  async searchExercises(q: { text: string; muscle?: string; equipment?: string; includeArchived?: boolean; limit?: number }): Promise<Exercise[]> {
    const where: string[] = ['(custom = 0 OR owner_id = ?)'];
    const params: SqlValue[] = [this.ownerId];
    if (!q.includeArchived) where.push('archived = 0');
    if (q.equipment) {
      where.push('equipment = ?');
      params.push(q.equipment);
    }
    const text = q.text.trim();
    if (text) {
      where.push("name LIKE ? ESCAPE '\\' COLLATE NOCASE");
      params.push(`%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
    }
    if (q.muscle) {
      where.push('primary_muscles LIKE ?');
      params.push(`%"${q.muscle}"%`);
    }
    const rows = await this.db.all<ExerciseRow & { last_used_at: number | null }>(
      `SELECT * FROM exercise ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
        ORDER BY (last_used_at IS NULL), last_used_at DESC, name COLLATE NOCASE${q.limit ? ' LIMIT ?' : ''}`,
      // No default cap: the Library and picker list the whole catalog (876 + custom) in a FlatList.
      q.limit ? [...params, q.limit] : params,
    );
    const recent = rows.filter((r) => r.last_used_at != null).slice(0, 10);
    const rest = rows.filter((r) => !recent.includes(r)).sort((a, b) => a.name.localeCompare(b.name));
    return [...recent, ...rest].map(mapExercise);
  }

  // ---------------------------------------------------------------------------------------
  // Routines and planned workouts (User Story 2).

  async listRoutines(): Promise<RoutineView[]> {
    return loadRoutines(this.db, this.ownerId);
  }

  /**
   * Weekly plan: the routine scheduled for `date` (default today), or null on a rest day. A
   * scheduled id whose routine was deleted, or has not synced to this phone yet, reads as null.
   */
  async scheduledRoutine(date: string = this.today()): Promise<RoutineView | null> {
    const id = (await this.getSettings()).schedule[String(expoWeekday(date)) as '1'];
    if (!id) return null;
    const [r] = await loadRoutines(this.db, this.ownerId, id);
    return r ?? null;
  }

  async getRoutine(id: string): Promise<RoutineView> {
    const [r] = await loadRoutines(this.db, this.ownerId, id);
    if (!r) throw new RepositoryError('NOT_FOUND', 'That routine no longer exists.');
    return r;
  }

  /** FR-019, FR-020: create or replace a routine; items are stored in the given order. */
  async saveRoutine(input: { id?: string; name: string; items: RoutineItemInput[] }): Promise<RoutineView> {
    const name = input.name.trim();
    const n = validateRoutineName(name);
    if (!n.ok) throw new RepositoryError('VALIDATION', n.message, n.field);
    if (!input.items.length) throw new RepositoryError('VALIDATION', 'Add at least one exercise.', 'items');
    const types = new Map<string, Exercise['loggingType']>();
    for (const [i, item] of input.items.entries()) {
      const ex = await this.db.get<{ logging_type: Exercise['loggingType'] }>('SELECT logging_type FROM exercise WHERE id = ?', [item.exerciseId]);
      if (!ex) throw new RepositoryError('NOT_FOUND', 'That exercise is not in the library.', 'items');
      const v = validateRoutineItem(ex.logging_type, item);
      if (!v.ok) throw new RepositoryError('VALIDATION', v.message, v.field, { index: i });
      types.set(item.exerciseId, ex.logging_type);
    }
    const key = normalizeName(name);
    const clash = await this.db.get<{ id: string }>('SELECT id FROM routine WHERE owner_id = ? AND name_key = ? AND id IS NOT ?', [this.ownerId, key, input.id ?? null]);
    if (clash) throw new RepositoryError('DUPLICATE_NAME', 'You already have a routine with that name.', 'name');
    const id = input.id ?? this.deps.uuid();
    const now = this.deps.now();
    return this.mutate(['routines'], async (tx) => {
      if (input.id) {
        const r = await tx.run('UPDATE routine SET name = ?, name_key = ?, updated_at = ? WHERE id = ? AND owner_id = ?', [name, key, now, id, this.ownerId]);
        if (r.changes !== 1) throw new RepositoryError('NOT_FOUND', 'That routine no longer exists.');
        await tx.run('DELETE FROM routine_item WHERE routine_id = ?', [id]);
      } else {
        await tx.run('INSERT INTO routine (id, owner_id, name, name_key, created_at, updated_at, revision) VALUES (?, ?, ?, ?, ?, ?, 0)', [id, this.ownerId, name, key, now, now]);
      }
      for (const [i, item] of input.items.entries()) {
        const type = types.get(item.exerciseId);
        await tx.run(
          `INSERT INTO routine_item (id, routine_id, position, exercise_id, set_count, target_reps, target_seconds, target_load_tenths,
             target_unit, target_rir_min, target_rir_max, rest_mode, rest_s) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            this.deps.uuid(),
            id,
            i + 1,
            item.exerciseId,
            item.setCount,
            type === 'seconds' ? null : (item.targetReps ?? null),
            type === 'seconds' ? (item.targetSeconds ?? null) : null,
            type === 'weight_reps' ? (item.targetLoadTenths ?? null) : null,
            type === 'weight_reps' && item.targetLoadTenths != null ? (item.targetUnit ?? null) : null,
            type === 'seconds' ? null : (item.targetRirMin ?? null),
            type === 'seconds' ? null : (item.targetRirMax ?? null),
            item.restMode,
            item.restMode === 'custom' ? (item.restSeconds ?? null) : null,
          ],
        );
      }
      const [view] = await loadRoutines(tx, this.ownerId, id);
      await appendOperation(tx, this.deps, { ownerId: this.ownerId, aggregateType: 'routine', aggregateId: id, baseRevision: view.revision, payload: routinePayload(view) });
      return view;
    });
  }

  /** FR-019: delete a routine; workouts started from it keep their snapshot (FR-021). */
  async deleteRoutine(id: string): Promise<void> {
    const r = await this.getRoutine(id);
    await this.mutate(['routines'], async (tx) => {
      await tx.run('DELETE FROM routine WHERE id = ?', [id]);
      await appendOperation(tx, this.deps, { ownerId: this.ownerId, aggregateType: 'routine', aggregateId: id, baseRevision: r.revision, payload: { deleted: true } });
    });
  }

  /** FR-021, TR-01: snapshot the routine into a new active workout with pending rows. */
  async startFromRoutine(routineId: string): Promise<WorkoutView> {
    const routine = await this.getRoutine(routineId);
    const active = await this.db.get<{ id: string }>("SELECT id FROM workout WHERE owner_id = ? AND state = 'active'", [this.ownerId]);
    if (active) throw new RepositoryError('ACTIVE_EXISTS', 'Finish or discard the unfinished workout first.', undefined, { workoutId: active.id });
    const settings = await this.getSettings();
    const id = this.deps.uuid();
    return this.mutate(['activeWorkout'], async (tx) => {
      await tx.run(
        "INSERT INTO workout (id, owner_id, workout_date, state, started_at, routine_id, routine_name, revision) VALUES (?, ?, ?, 'active', ?, ?, ?, 0)",
        [id, this.ownerId, this.today(), this.deps.now(), routine.id, routine.name],
      );
      for (const item of routine.items) {
        const entryId = this.deps.uuid();
        await tx.run('INSERT INTO entry (id, workout_id, exercise_id, position, unit, rest_mode, rest_s, planned) VALUES (?, ?, ?, ?, ?, ?, ?, 1)', [
          entryId,
          id,
          item.exercise.id,
          item.position,
          item.targetUnit ?? settings.unit ?? 'kg',
          item.restMode,
          item.restSeconds,
        ]);
        for (let n = 1; n <= item.setCount; n++) {
          await tx.run(
            `INSERT INTO set_row (id, entry_id, position, phase, state, target_reps, target_seconds, target_load_tenths, target_unit, target_rir_min, target_rir_max)
             VALUES (?, ?, ?, 'working', 'pending', ?, ?, ?, ?, ?, ?)`,
            [this.deps.uuid(), entryId, n, item.targetReps, item.targetSeconds, item.targetLoadTenths, item.targetUnit, item.targetRirMin, item.targetRirMax],
          );
        }
        await tx.run('UPDATE exercise SET last_used_at = ? WHERE id = ?', [this.deps.now(), item.exercise.id]);
      }
      await this.clearUndoIn(tx);
      return this.queueWorkout(tx, id);
    });
  }

  private async changeSetState(setId: string, from: 'pending' | 'skipped' | 'done', to: 'pending' | 'skipped', scopes: ChangeScope[]) {
    const row = await this.db.get<{ entry_id: string; state: string }>('SELECT entry_id, state FROM set_row WHERE id = ?', [setId]);
    if (!row || row.state !== from) throw new RepositoryError('NOT_FOUND', 'That set has already changed.');
    const ctx = await this.entryContext(this.db, row.entry_id, { requireActive: true });
    return this.mutate(scopes, async (tx) => {
      // Undo keeps the last actual values as the row's editable draft (data-model.md set_row).
      await tx.run(`UPDATE set_row SET state = ?${from === 'done' ? ', completed_at = NULL' : ''} WHERE id = ?`, [to, setId]);
      // FR-027: undoing the set that started the countdown clears it.
      if (from === 'done') await tx.run('UPDATE device_state SET rest_set_id = NULL, rest_deadline_at = NULL, rest_remaining_ms = NULL WHERE id = 1 AND rest_set_id = ?', [setId]);
      await this.clearUndoIn(tx);
      return this.queueWorkout(tx, ctx.workout_id);
    });
  }

  /** FR-022: pending → skipped. */
  skipSet(setId: string) {
    return this.changeSetState(setId, 'pending', 'skipped', ['activeWorkout']);
  }

  /** FR-022: skipped → pending. */
  unskipSet(setId: string) {
    return this.changeSetState(setId, 'skipped', 'pending', ['activeWorkout']);
  }

  /** FR-022: done → pending; the actual values stay as the editable draft. */
  undoSet(setId: string) {
    return this.changeSetState(setId, 'done', 'pending', ['activeWorkout', 'rest']);
  }

  // ---------------------------------------------------------------------------------------
  // Reuse (User Story 4).

  /**
   * FR-025: routine items from a finished workout, in the order performed. Each exercise keeps its
   * number of completed sets; the rep or time target comes from the last completed set; loads
   * become targets only when `useResultsAsTargets` is on. Exercises without a completed set are
   * left out. Shown to the lifter for review before saving.
   */
  async previewRoutineFromWorkout(workoutId: string, opts: { useResultsAsTargets: boolean }): Promise<RoutineItemInput[]> {
    const w = await this.requireWorkout(this.db, workoutId);
    if (w.state !== 'finished') throw new RepositoryError('VALIDATION', 'Finish the workout before saving it as a routine.', 'workout');
    return w.entries
      .map((e) => ({ e, done: e.sets.filter((s) => s.state === 'done' && s.phase === 'working') }))
      .filter(({ done }) => done.length > 0)
      .map(({ e, done }) => {
        const last = done[done.length - 1];
        const type = e.exercise.loggingType;
        return {
          exerciseId: e.exercise.id,
          setCount: Math.min(done.length, 20),
          targetReps: type === 'seconds' ? null : last.actualReps,
          targetSeconds: type === 'seconds' ? last.actualSeconds : null,
          targetLoadTenths: opts.useResultsAsTargets && type === 'weight_reps' ? last.actualLoadTenths : null,
          targetUnit: opts.useResultsAsTargets && type === 'weight_reps' ? last.actualUnit : null,
          restMode: e.restMode,
          restSeconds: e.restMode === 'custom' ? e.restSeconds : null,
        };
      });
  }

  /** FR-025: save the reviewed preview as a new routine (name rules from FR-019). */
  async saveWorkoutAsRoutine(workoutId: string, opts: { name: string; useResultsAsTargets: boolean }): Promise<RoutineView> {
    const items = await this.previewRoutineFromWorkout(workoutId, { useResultsAsTargets: opts.useResultsAsTargets });
    return this.saveRoutine({ name: opts.name, items });
  }

  // ---------------------------------------------------------------------------------------
  // P3: history, corrections and custom exercises (specs/003-history-library).

  /** FR-301, FR-303. */
  listHistory(opts: HistoryFilters & { after?: HistoryCursor | null; limit?: number } = {}): Promise<{ rows: HistoryRow[]; next: HistoryCursor | null }> {
    return listHistory(this.db, this.ownerId, opts);
  }

  /** FR-308. */
  /** T301: finished workouts with done working sets in [from, to] for P4 (data-model.md). */
  progressWorkouts(from: string | null, to: string): Promise<PWorkout[]> {
    return loadProgressWorkouts(this.db, this.ownerId, from, to);
  }

  earliestFinishedDate(): Promise<string | null> {
    return earliestFinishedDate(this.db, this.ownerId);
  }

  exerciseHistory(exerciseId: string): Promise<ExerciseSession[]> {
    return exerciseHistory(this.db, this.ownerId, exerciseId);
  }

  /** FR-304: move a workout to another day (never the future). */
  async changeWorkoutDate(workoutId: string, date: string): Promise<WorkoutView> {
    if (!isValidDateString(date)) throw new RepositoryError('VALIDATION', 'Choose a valid date.', 'date');
    if (isFutureDate(date, this.today())) throw new RepositoryError('VALIDATION', 'Workouts cannot be dated in the future.', 'date');
    const w = await this.requireWorkout(this.db, workoutId);
    return this.mutate(this.scopesFor(w.state), async (tx) => {
      await tx.run('UPDATE workout SET workout_date = ? WHERE id = ? AND owner_id = ?', [date, workoutId, this.ownerId]);
      return this.queueWorkout(tx, workoutId);
    });
  }

  /** FR-306: confirmed deletion of a finished workout; a tombstone is queued (P2). */
  async deleteFinishedWorkout(workoutId: string): Promise<void> {
    const w = await this.requireWorkout(this.db, workoutId);
    if (w.state !== 'finished') throw new RepositoryError('VALIDATION', 'Use Discard for a workout in progress.', 'workout');
    await this.mutate(['finishedWorkouts', 'exercises'], async (tx) => {
      await tx.run('DELETE FROM set_row WHERE entry_id IN (SELECT id FROM entry WHERE workout_id = ?)', [workoutId]);
      await tx.run('DELETE FROM entry WHERE workout_id = ?', [workoutId]);
      await tx.run('DELETE FROM workout WHERE id = ? AND owner_id = ?', [workoutId, this.ownerId]);
      await appendOperation(tx, this.deps, { ownerId: this.ownerId, aggregateType: 'workout', aggregateId: workoutId, baseRevision: w.revision, payload: { deleted: true } });
    });
  }

  async getExercise(id: string): Promise<Exercise> {
    const r = await this.db.get<Parameters<typeof mapExercise>[0] & { owner_id: string | null }>('SELECT * FROM exercise WHERE id = ?', [id]);
    if (!r || (r.custom === 1 && r.owner_id !== this.ownerId)) throw new RepositoryError('NOT_FOUND', 'That exercise is not in your library.');
    return mapExercise(r);
  }

  private exercisePayload(r: { name: string; logging_type: LoggingType; primary_muscles: string; secondary_muscles: string; archived: number; ever_used: number }) {
    return {
      name: r.name,
      loggingType: r.logging_type,
      primaryMuscles: JSON.parse(r.primary_muscles) as string[],
      secondaryMuscles: JSON.parse(r.secondary_muscles) as string[],
      archived: r.archived === 1,
      everUsed: r.ever_used === 1,
    };
  }

  private async queueExercise(tx: SqlDriver, id: string) {
    const r = await tx.get<{ name: string; logging_type: LoggingType; primary_muscles: string; secondary_muscles: string; archived: number; ever_used: number; revision: number }>(
      'SELECT name, logging_type, primary_muscles, secondary_muscles, archived, ever_used, revision FROM exercise WHERE id = ?',
      [id],
    );
    if (!r) return;
    await appendOperation(tx, this.deps, { ownerId: this.ownerId, aggregateType: 'exercise', aggregateId: id, baseRevision: r.revision, payload: this.exercisePayload(r) });
  }

  /** FR-309, FR-310, FR-312: create or edit a custom exercise. */
  async saveCustomExercise(input: { id?: string; name: string; loggingType: LoggingType; primaryMuscles?: string[]; secondaryMuscles?: string[] }): Promise<Exercise> {
    const name = input.name.trim();
    const v = validateRoutineName(name);
    if (!v.ok) throw new RepositoryError('VALIDATION', v.message.replace('routine', 'exercise'), 'name');
    if (!['weight_reps', 'reps', 'seconds'].includes(input.loggingType)) throw new RepositoryError('VALIDATION', 'Choose how the exercise is logged.', 'loggingType');
    const key = normalizeName(name);
    const clash = await this.db.get<{ name: string }>(
      'SELECT name FROM exercise WHERE name_key = ? AND id IS NOT ? AND (custom = 0 OR owner_id = ?)',
      [key, input.id ?? null, this.ownerId],
    );
    if (clash) throw new RepositoryError('DUPLICATE_NAME', `"${clash.name}" is already in the library.`, 'name');
    const primary = JSON.stringify(input.primaryMuscles ?? []);
    const secondary = JSON.stringify((input.secondaryMuscles ?? []).filter((m) => !(input.primaryMuscles ?? []).includes(m)));
    const id = input.id ?? this.deps.uuid();
    if (input.id) {
      const cur = await this.db.get<{ custom: number; owner_id: string | null; logging_type: LoggingType; ever_used: number }>(
        'SELECT custom, owner_id, logging_type, ever_used FROM exercise WHERE id = ?',
        [input.id],
      );
      if (!cur || cur.custom !== 1 || cur.owner_id !== this.ownerId) throw new RepositoryError('VALIDATION', 'Only your own exercises can be edited.', 'id');
      if (cur.ever_used === 1 && cur.logging_type !== input.loggingType) {
        throw new RepositoryError('VALIDATION', 'This exercise already has recorded sets, so how it is logged cannot change.', 'loggingType');
      }
    }
    await this.mutate(['exercises', 'finishedWorkouts', 'routines', 'activeWorkout'], async (tx) => {
      if (input.id) {
        await tx.run('UPDATE exercise SET name = ?, name_key = ?, logging_type = ?, primary_muscles = ?, secondary_muscles = ? WHERE id = ?', [
          name, key, input.loggingType, primary, secondary, id,
        ]);
      } else {
        await tx.run(
          `INSERT INTO exercise (id, source_id, name, logging_type, category, equipment, primary_muscles, secondary_muscles, instructions,
             owner_id, custom, archived, ever_used, name_key, revision)
           VALUES (?, ?, ?, ?, 'custom', 'other', ?, ?, '', ?, 1, 0, 0, ?, 0)`,
          [id, `custom:${id}`, name, input.loggingType, primary, secondary, this.ownerId, key],
        );
      }
      await this.queueExercise(tx, id);
    });
    return this.getExercise(id);
  }

  /** FR-311: archive or restore; history and routines keep the exercise. */
  async setExerciseArchived(id: string, archived: boolean): Promise<Exercise> {
    const cur = await this.db.get<{ custom: number; owner_id: string | null }>('SELECT custom, owner_id FROM exercise WHERE id = ?', [id]);
    if (!cur || cur.custom !== 1 || cur.owner_id !== this.ownerId) throw new RepositoryError('VALIDATION', 'Only your own exercises can be archived.', 'id');
    await this.mutate(['exercises', 'routines'], async (tx) => {
      await tx.run('UPDATE exercise SET archived = ? WHERE id = ?', [archived ? 1 : 0, id]);
      await this.queueExercise(tx, id);
    });
    return this.getExercise(id);
  }

  /** FR-311: only an exercise that was never used can be deleted. */
  async deleteCustomExercise(id: string): Promise<void> {
    const cur = await this.db.get<{ custom: number; owner_id: string | null; ever_used: number; revision: number }>(
      'SELECT custom, owner_id, ever_used, revision FROM exercise WHERE id = ?',
      [id],
    );
    if (!cur || cur.custom !== 1 || cur.owner_id !== this.ownerId) throw new RepositoryError('VALIDATION', 'Only your own exercises can be deleted.', 'id');
    const inUse = await this.db.get('SELECT 1 FROM entry WHERE exercise_id = ? UNION SELECT 1 FROM routine_item WHERE exercise_id = ?', [id, id]);
    if (cur.ever_used === 1 || inUse) throw new RepositoryError('VALIDATION', 'This exercise is used in a workout or routine. Archive it instead.', 'id');
    await this.mutate(['exercises'], async (tx) => {
      await tx.run('DELETE FROM exercise WHERE id = ?', [id]);
      await appendOperation(tx, this.deps, { ownerId: this.ownerId, aggregateType: 'exercise', aggregateId: id, baseRevision: cur.revision, payload: { deleted: true } });
    });
  }

}
