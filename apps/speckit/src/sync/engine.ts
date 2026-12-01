// T115, T121, T127 — one sync pass: push the outbox (coalesced per record, research R19), then
// pull the account's feed (R17), with conflicts kept for the lifter (contracts/sync-gateway.md).
import type { SqlDriver } from '../data/driver';
import { appendOperation, type OutboxDeps } from '../data/outbox';
import { loadRoutines, routinePayload } from '../data/routines';
import { loadWorkout, workoutPayload } from '../data/workouts';
import type { ChangeScope } from '../state/changes';
import { applyRemote, ApplyError, SCOPES_FOR } from './apply';
import type { SyncGateway } from './gateway';
import {
  deleteConflict,
  getConflict,
  getRecord,
  getSyncState,
  listConflicts,
  putConflict,
  setInflight,
  setServerRevision,
  setSyncState,
  type Conflict,
} from './store';
import { SyncError, type MutationOp, type MutationResult, type SyncAggregateType } from './types';

export type SyncDeps = OutboxDeps & { emit: (scopes: ChangeScope[]) => void };

export type SyncSummary = {
  uploaded: number;
  conflicts: number;
  rejected: number;
  pulled: number;
  outcome: 'ok' | 'offline' | 'needs_sign_in' | 'error' | 'skipped';
  message?: string;
};

const PAGE = 200;

const REJECT_REASONS: Record<string, string> = {
  future_date: 'The cloud refused a workout dated in the future.',
  operation_reused: 'The cloud refused a change it had already seen with different content.',
  unknown_type: 'The cloud does not accept this kind of record yet.',
  unsupported_schema: 'The cloud needs a newer version of the app for this change.',
  invalid_payload: 'The cloud refused this change as invalid.',
};

type OutboxRow = {
  operation_id: string;
  local_seq: number;
  owner_id: string;
  aggregate_type: SyncAggregateType;
  aggregate_id: string;
  schema_version: number;
  timezone: string;
  payload: string;
  created_at: number;
};

function toOp(r: OutboxRow, base: number): MutationOp {
  return {
    operationId: r.operation_id,
    ownerId: r.owner_id,
    aggregateType: r.aggregate_type,
    aggregateId: r.aggregate_id,
    baseRevision: base,
    schemaVersion: r.schema_version,
    timezone: r.timezone,
    createdAt: r.created_at,
    payload: JSON.parse(r.payload) as Record<string, unknown>,
  };
}

export class SyncEngine {
  private running: Promise<SyncSummary> | null = null;

  constructor(
    private readonly db: SqlDriver,
    private readonly gateway: SyncGateway,
    private readonly deps: SyncDeps,
    readonly ownerId: string,
  ) {}

  /** One push + pull pass; concurrent calls share the pass in progress. */
  syncOnce(): Promise<SyncSummary> {
    if (!this.running) {
      this.running = this.run().finally(() => {
        this.running = null;
      });
    }
    return this.running;
  }

  private async run(): Promise<SyncSummary> {
    const summary: SyncSummary = { uploaded: 0, conflicts: 0, rejected: 0, pulled: 0, outcome: 'ok' };
    if (this.ownerId === 'device') return { ...summary, outcome: 'skipped' };
    await setSyncState(this.db, this.ownerId, { status: 'syncing' });
    this.deps.emit(['sync']);
    const touched = new Set<ChangeScope>(['sync']);
    try {
      await this.push(summary);
      await this.pull(summary, touched);
      await setSyncState(this.db, this.ownerId, { status: 'idle', lastError: null, lastSyncedAt: this.deps.now() });
    } catch (e) {
      const kind = e instanceof SyncError ? e.kind : 'server';
      const message = e instanceof Error ? e.message : String(e);
      summary.outcome = kind === 'network' ? 'offline' : kind === 'auth' ? 'needs_sign_in' : 'error';
      summary.message = message;
      await setSyncState(this.db, this.ownerId, { status: summary.outcome === 'error' ? 'error' : summary.outcome, lastError: message });
    }
    this.deps.emit([...touched]);
    return summary;
  }

  private async nextAggregate(): Promise<OutboxRow | null> {
    return (
      (await this.db.get<OutboxRow>(
        `SELECT o.* FROM outbox o
          WHERE o.owner_id = ?
            AND NOT EXISTS (SELECT 1 FROM sync_conflict c WHERE c.owner_id = o.owner_id
                              AND c.aggregate_type = o.aggregate_type AND c.aggregate_id = o.aggregate_id)
          ORDER BY o.local_seq LIMIT 1`,
        [this.ownerId],
      )) ?? null
    );
  }

  private async push(summary: SyncSummary) {
    for (let guard = 0; guard < 100_000; guard++) {
      const oldest = await this.nextAggregate();
      if (!oldest) return;
      const { aggregate_type: type, aggregate_id: id } = oldest;
      const rec = await getRecord(this.db, this.ownerId, type, id);
      const ops = await this.db.all<OutboxRow>(
        'SELECT * FROM outbox WHERE owner_id = ? AND aggregate_type = ? AND aggregate_id = ? ORDER BY local_seq',
        [this.ownerId, type, id],
      );
      // A reply that never arrived: resend that exact operation first (SC-202).
      const inflight = rec.inflightOperationId ? ops.find((o) => o.operation_id === rec.inflightOperationId) : undefined;
      const send = inflight ?? ops[ops.length - 1];
      const base = inflight ? (rec.inflightBase ?? rec.serverRevision) : rec.serverRevision;
      const payload = JSON.parse(send.payload) as Record<string, unknown>;

      // Created and deleted before ever reaching the cloud: nothing to send.
      if (!inflight && base === 0 && payload.deleted === true) {
        await this.db.run('DELETE FROM outbox WHERE owner_id = ? AND aggregate_type = ? AND aggregate_id = ? AND local_seq <= ?', [
          this.ownerId, type, id, send.local_seq,
        ]);
        continue;
      }

      if (!inflight) await setInflight(this.db, this.ownerId, type, id, send.operation_id, base);
      const result: MutationResult = await this.gateway.applyMutation(toOp(send, base));

      if (result.status === 'applied' || result.status === 'duplicate') {
        await this.db.transaction(async (tx) => {
          await tx.run('DELETE FROM outbox WHERE owner_id = ? AND aggregate_type = ? AND aggregate_id = ? AND local_seq <= ?', [
            this.ownerId, type, id, send.local_seq,
          ]);
          await setServerRevision(tx, this.ownerId, type, id, result.revision);
        });
        summary.uploaded += 1;
      } else if (result.status === 'conflict') {
        await this.db.transaction(async (tx) => {
          await setInflight(tx, this.ownerId, type, id, null, null);
          await putConflict(tx, this.ownerId, {
            aggregateType: type,
            aggregateId: id,
            kind: result.kind,
            reason: result.kind === 'active' ? 'Another workout is already in progress on another phone.' : 'Changed on another phone.',
            remotePayload: result.payload,
            remoteRevision: result.revision,
            remoteDeleted: result.deleted,
            createdAt: this.deps.now(),
          });
        });
        summary.conflicts += 1;
      } else {
        const code = (result as { reason: string }).reason;
        await this.db.transaction(async (tx) => {
          await setInflight(tx, this.ownerId, type, id, null, null);
          await putConflict(tx, this.ownerId, {
            aggregateType: type,
            aggregateId: id,
            kind: 'rejected',
            reason: REJECT_REASONS[code] ?? `The cloud refused this change (${code}).`,
            remotePayload: null,
            remoteRevision: null,
            remoteDeleted: false,
            createdAt: this.deps.now(),
          });
        });
        summary.rejected += 1;
      }
    }
  }

  private async pull(summary: SyncSummary, touched: Set<ChangeScope>) {
    let cursor = (await getSyncState(this.db, this.ownerId)).cursor;
    for (;;) {
      const { changes, lastSeq } = await this.gateway.pullChanges(cursor, PAGE);
      await this.db.transaction(async (tx) => {
        for (const c of changes) {
          const rec = await getRecord(tx, this.ownerId, c.aggregateType, c.aggregateId);
          if (c.revision <= rec.serverRevision) continue;
          const dirty = await tx.get(
            `SELECT 1 FROM outbox WHERE owner_id = ? AND aggregate_type = ? AND aggregate_id = ?
             UNION SELECT 1 FROM sync_conflict WHERE owner_id = ? AND aggregate_type = ? AND aggregate_id = ?`,
            [this.ownerId, c.aggregateType, c.aggregateId, this.ownerId, c.aggregateType, c.aggregateId],
          );
          if (dirty) continue; // the upload will meet the newer revision and keep both (FR-214)
          try {
            await applyRemote(tx, this.ownerId, c.aggregateType, c.aggregateId, c.payload, c.deleted, this.deps.uuid, this.deps.now());
            await setServerRevision(tx, this.ownerId, c.aggregateType, c.aggregateId, c.revision);
            SCOPES_FOR[c.aggregateType].forEach((s) => touched.add(s));
            summary.pulled += 1;
          } catch (e) {
            if (!(e instanceof ApplyError)) throw e;
            await putConflict(tx, this.ownerId, {
              aggregateType: c.aggregateType,
              aggregateId: c.aggregateId,
              kind: e.kind,
              reason: e.message,
              remotePayload: c.payload,
              remoteRevision: c.revision,
              remoteDeleted: c.deleted,
              createdAt: this.deps.now(),
            });
            summary.conflicts += 1;
          }
        }
        cursor = lastSeq;
        await setSyncState(tx, this.ownerId, { cursor });
      });
      if (changes.length < PAGE) return;
    }
  }

  async conflicts(): Promise<Conflict[]> {
    return listConflicts(this.db, this.ownerId);
  }

  /** "Keep the cloud's": the phone takes the cloud version and drops its pending change. */
  async resolveKeepCloud(type: SyncAggregateType, id: string): Promise<void> {
    const c = await getConflict(this.db, this.ownerId, type, id);
    if (!c) return;
    await this.db.transaction(async (tx) => {
      const hasCloud = c.remoteRevision != null && c.remoteRevision > 0;
      if (hasCloud) {
        await applyRemote(tx, this.ownerId, type, id, c.remotePayload, c.remoteDeleted, this.deps.uuid, this.deps.now());
      } else if (type !== 'settings') {
        // The cloud has never had this record: discarding the local change removes it.
        await tx.run(`DELETE FROM ${type === 'workout' ? 'workout' : 'routine'} WHERE id = ? AND owner_id = ?`, [id, this.ownerId]);
      }
      await tx.run('DELETE FROM outbox WHERE owner_id = ? AND aggregate_type = ? AND aggregate_id = ?', [this.ownerId, type, id]);
      await setServerRevision(tx, this.ownerId, type, id, c.remoteRevision ?? 0);
      await deleteConflict(tx, this.ownerId, type, id);
    });
    this.deps.emit(['sync', ...SCOPES_FOR[type]]);
  }

  /**
   * "Keep this phone's". Workouts become a new copy so the cloud copy stays intact (finished, so
   * there is never a second active workout); routines and settings are re-sent on top of the
   * cloud revision.
   */
  async resolveKeepPhone(type: SyncAggregateType, id: string): Promise<void> {
    const c = await getConflict(this.db, this.ownerId, type, id);
    if (!c) return;
    if (c.kind === 'rejected') return this.resolveKeepCloud(type, id);
    await this.db.transaction(async (tx) => {
      if (type === 'workout') {
        const w = await loadWorkout(tx, id);
        if (w) {
          const copyId = this.deps.uuid();
          const now = this.deps.now();
          await tx.run(
            `INSERT INTO workout (id, owner_id, workout_date, state, started_at, finished_at, last_set_at, routine_id, routine_name, revision)
             VALUES (?, ?, ?, 'finished', ?, ?, ?, ?, ?, 0)`,
            [copyId, this.ownerId, w.workoutDate, w.startedAt, w.finishedAt ?? w.lastSetAt ?? now, w.lastSetAt, w.routineId, w.routineName],
          );
          for (const e of w.entries) {
            const entryId = this.deps.uuid();
            await tx.run(
              'INSERT INTO entry (id, workout_id, exercise_id, position, unit, rest_mode, rest_s, planned) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
              [entryId, copyId, e.exercise.id, e.position, e.unit, e.restMode, e.restSeconds, e.planned ? 1 : 0],
            );
            for (const s of e.sets) {
              // Pending rows of an unfinished copy become skipped so the copy is a valid finished workout.
              const state = s.state === 'pending' ? 'skipped' : s.state;
              await tx.run(
                `INSERT INTO set_row (id, entry_id, position, phase, state, target_reps, target_seconds, target_load_tenths, target_unit,
                   target_rir_min, target_rir_max, actual_load_tenths, actual_unit, actual_reps, actual_seconds, actual_rir, completed_at)
                 VALUES (?, ?, ?, 'working', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                  this.deps.uuid(), entryId, s.position, state, s.targetReps, s.targetSeconds, s.targetLoadTenths, s.targetUnit,
                  s.targetRirMin, s.targetRirMax, state === 'done' ? s.actualLoadTenths : null, state === 'done' ? s.actualUnit : null,
                  state === 'done' ? s.actualReps : null, state === 'done' ? s.actualSeconds : null, state === 'done' ? s.actualRir : null,
                  state === 'done' ? s.completedAt : null,
                ],
              );
            }
          }
          const copy = await loadWorkout(tx, copyId);
          if (copy) await appendOperation(tx, this.deps, { ownerId: this.ownerId, aggregateType: 'workout', aggregateId: copyId, baseRevision: 0, payload: workoutPayload(copy) });
        }
        // The original id now follows the cloud.
        const hasCloud = c.remoteRevision != null && c.remoteRevision > 0;
        if (hasCloud) await applyRemote(tx, this.ownerId, type, id, c.remotePayload, c.remoteDeleted, this.deps.uuid, this.deps.now());
        else await tx.run('DELETE FROM workout WHERE id = ? AND owner_id = ?', [id, this.ownerId]);
        await tx.run('DELETE FROM outbox WHERE owner_id = ? AND aggregate_type = ? AND aggregate_id = ?', [this.ownerId, type, id]);
        await setServerRevision(tx, this.ownerId, type, id, c.remoteRevision ?? 0);
      } else {
        await tx.run('DELETE FROM outbox WHERE owner_id = ? AND aggregate_type = ? AND aggregate_id = ?', [this.ownerId, type, id]);
        await setServerRevision(tx, this.ownerId, type, id, c.remoteRevision ?? 0);
        let payload: Record<string, unknown> | null = null;
        if (type === 'routine') {
          const [r] = await loadRoutines(tx, this.ownerId, id);
          payload = r ? routinePayload(r) : { deleted: true };
        } else {
          const s = await tx.get<{ unit: string | null; show_equivalent: number; text_scale: number; default_rest_s: number }>(
            'SELECT unit, show_equivalent, text_scale, default_rest_s FROM settings WHERE owner_id = ?',
            [this.ownerId],
          );
          if (s) payload = { unit: s.unit, showEquivalent: s.show_equivalent === 1, textScale: s.text_scale, defaultRestSeconds: s.default_rest_s };
        }
        if (payload) await appendOperation(tx, this.deps, { ownerId: this.ownerId, aggregateType: type, aggregateId: id, baseRevision: c.remoteRevision ?? 0, payload });
      }
      await deleteConflict(tx, this.ownerId, type, id);
    });
    this.deps.emit(['sync', ...SCOPES_FOR[type]]);
  }
}
