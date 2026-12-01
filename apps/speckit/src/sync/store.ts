// T114 — phone-side sync bookkeeping and the derived six-state status (data-model.md, FR-216).
import type { SqlDriver } from '../data/driver';
import type { SyncAggregateType } from './types';

export type RecordStatus = 'device' | 'waiting' | 'uploaded' | 'needs_sign_in' | 'attention';
export type SyncStatus = 'idle' | 'syncing' | 'offline' | 'needs_sign_in' | 'error';

export type ConflictKind = 'revision' | 'active' | 'rejected';
export type Conflict = {
  aggregateType: SyncAggregateType;
  aggregateId: string;
  kind: ConflictKind;
  reason: string;
  remotePayload: Record<string, unknown> | null;
  remoteRevision: number | null;
  remoteDeleted: boolean;
  createdAt: number;
};

export type SyncStateRow = { cursor: number; lastSyncedAt: number | null; status: SyncStatus; lastError: string | null };

export async function getRecord(db: SqlDriver, owner: string, type: string, id: string) {
  const r = await db.get<{ server_revision: number; inflight_operation_id: string | null; inflight_base: number | null }>(
    'SELECT server_revision, inflight_operation_id, inflight_base FROM sync_record WHERE owner_id = ? AND aggregate_type = ? AND aggregate_id = ?',
    [owner, type, id],
  );
  return { serverRevision: r?.server_revision ?? 0, inflightOperationId: r?.inflight_operation_id ?? null, inflightBase: r?.inflight_base ?? null };
}

export async function setServerRevision(db: SqlDriver, owner: string, type: string, id: string, revision: number) {
  await db.run(
    `INSERT INTO sync_record (owner_id, aggregate_type, aggregate_id, server_revision, inflight_operation_id, inflight_base)
     VALUES (?, ?, ?, ?, NULL, NULL)
     ON CONFLICT (owner_id, aggregate_type, aggregate_id)
     DO UPDATE SET server_revision = excluded.server_revision, inflight_operation_id = NULL, inflight_base = NULL`,
    [owner, type, id, revision],
  );
}

export async function setInflight(db: SqlDriver, owner: string, type: string, id: string, operationId: string | null, base: number | null) {
  await db.run(
    `INSERT INTO sync_record (owner_id, aggregate_type, aggregate_id, server_revision, inflight_operation_id, inflight_base)
     VALUES (?, ?, ?, 0, ?, ?)
     ON CONFLICT (owner_id, aggregate_type, aggregate_id)
     DO UPDATE SET inflight_operation_id = excluded.inflight_operation_id, inflight_base = excluded.inflight_base`,
    [owner, type, id, operationId, base],
  );
}

export async function putConflict(db: SqlDriver, owner: string, c: Conflict) {
  await db.run(
    `INSERT OR REPLACE INTO sync_conflict (owner_id, aggregate_type, aggregate_id, kind, reason, remote_payload, remote_revision, remote_deleted, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [owner, c.aggregateType, c.aggregateId, c.kind, c.reason, c.remotePayload ? JSON.stringify(c.remotePayload) : null, c.remoteRevision, c.remoteDeleted ? 1 : 0, c.createdAt],
  );
}

export async function deleteConflict(db: SqlDriver, owner: string, type: string, id: string) {
  await db.run('DELETE FROM sync_conflict WHERE owner_id = ? AND aggregate_type = ? AND aggregate_id = ?', [owner, type, id]);
}

type ConflictRow = {
  aggregate_type: SyncAggregateType;
  aggregate_id: string;
  kind: ConflictKind;
  reason: string;
  remote_payload: string | null;
  remote_revision: number | null;
  remote_deleted: number;
  created_at: number;
};

function mapConflict(r: ConflictRow): Conflict {
  return {
    aggregateType: r.aggregate_type,
    aggregateId: r.aggregate_id,
    kind: r.kind,
    reason: r.reason,
    remotePayload: r.remote_payload ? (JSON.parse(r.remote_payload) as Record<string, unknown>) : null,
    remoteRevision: r.remote_revision,
    remoteDeleted: r.remote_deleted === 1,
    createdAt: r.created_at,
  };
}

export async function getConflict(db: SqlDriver, owner: string, type: string, id: string): Promise<Conflict | null> {
  const r = await db.get<ConflictRow>('SELECT * FROM sync_conflict WHERE owner_id = ? AND aggregate_type = ? AND aggregate_id = ?', [owner, type, id]);
  return r ? mapConflict(r) : null;
}

export async function listConflicts(db: SqlDriver, owner: string): Promise<Conflict[]> {
  return (await db.all<ConflictRow>('SELECT * FROM sync_conflict WHERE owner_id = ? ORDER BY created_at', [owner])).map(mapConflict);
}

export async function getSyncState(db: SqlDriver, owner: string): Promise<SyncStateRow> {
  const r = await db.get<{ cursor: number; last_synced_at: number | null; status: SyncStatus; last_error: string | null }>(
    'SELECT cursor, last_synced_at, status, last_error FROM sync_state WHERE owner_id = ?',
    [owner],
  );
  return { cursor: r?.cursor ?? 0, lastSyncedAt: r?.last_synced_at ?? null, status: r?.status ?? 'idle', lastError: r?.last_error ?? null };
}

export async function setSyncState(db: SqlDriver, owner: string, patch: Partial<SyncStateRow>) {
  const cur = await getSyncState(db, owner);
  const next = { ...cur, ...patch };
  await db.run(
    `INSERT INTO sync_state (owner_id, cursor, last_synced_at, status, last_error) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (owner_id) DO UPDATE SET cursor = excluded.cursor, last_synced_at = excluded.last_synced_at,
       status = excluded.status, last_error = excluded.last_error`,
    [owner, next.cursor, next.lastSyncedAt, next.status, next.lastError],
  );
}

export async function pendingCount(db: SqlDriver, owner: string): Promise<number> {
  const r = await db.get<{ n: number }>(
    `SELECT COUNT(*) AS n FROM (SELECT DISTINCT aggregate_type, aggregate_id FROM outbox WHERE owner_id = ?)`,
    [owner],
  );
  return r?.n ?? 0;
}

/** FR-216 status rules, in order (data-model.md "Status of one record"). */
export async function recordStatus(db: SqlDriver, owner: string, type: string, id: string): Promise<RecordStatus> {
  if (owner === 'device') return 'device';
  if (await getConflict(db, owner, type, id)) return 'attention';
  const pending = await db.get<{ n: number }>(
    'SELECT COUNT(*) AS n FROM outbox WHERE owner_id = ? AND aggregate_type = ? AND aggregate_id = ?',
    [owner, type, id],
  );
  if (pending?.n) {
    const state = await getSyncState(db, owner);
    return state.status === 'needs_sign_in' ? 'needs_sign_in' : 'waiting';
  }
  return 'uploaded';
}
