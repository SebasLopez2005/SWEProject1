// T019 — pending changes (FR-013). One immutable row per confirmed mutation, written inside the
// mutation's transaction: data-model.md outbox.operation_id, outbox.local_seq, outbox.owner_id,
// outbox.aggregate_type, outbox.base_revision, outbox.schema_version, outbox.timezone,
// outbox.created_at and outbox.payload (contracts/outbox-operation.schema.json).
import type { SqlDriver } from './driver';
import { SCHEMA_VERSION } from './schema';

export type AggregateType = 'workout' | 'routine' | 'settings' | 'exercise' | 'goal' | 'bodyweight';

export type OutboxOperation = {
  operationId: string;
  localSeq: number;
  ownerId: string;
  aggregateType: AggregateType;
  aggregateId: string;
  baseRevision: number;
  schemaVersion: number;
  timezone: string;
  createdAt: number;
  payload: unknown;
};

export type OutboxDeps = { now: () => number; uuid: () => string; timezone: () => string };

export async function appendOperation(
  tx: SqlDriver,
  deps: OutboxDeps,
  op: { ownerId: string; aggregateType: AggregateType; aggregateId: string; baseRevision: number; payload: unknown },
): Promise<OutboxOperation> {
  const seq = await tx.get<{ s: number | null }>('SELECT MAX(local_seq) AS s FROM outbox WHERE owner_id = ?', [op.ownerId]);
  const row: OutboxOperation = {
    operationId: deps.uuid(),
    localSeq: (seq?.s ?? 0) + 1,
    ownerId: op.ownerId,
    aggregateType: op.aggregateType,
    aggregateId: op.aggregateId,
    baseRevision: op.baseRevision,
    schemaVersion: SCHEMA_VERSION,
    timezone: deps.timezone(),
    createdAt: deps.now(),
    payload: op.payload,
  };
  await tx.run(
    `INSERT INTO outbox (operation_id, local_seq, owner_id, aggregate_type, aggregate_id, base_revision, schema_version, timezone, payload, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      row.operationId,
      row.localSeq,
      row.ownerId,
      row.aggregateType,
      row.aggregateId,
      row.baseRevision,
      row.schemaVersion,
      row.timezone,
      JSON.stringify(row.payload),
      row.createdAt,
    ],
  );
  return row;
}

export async function listOperations(driver: SqlDriver, ownerId: string): Promise<OutboxOperation[]> {
  const rows = await driver.all<{
    operation_id: string;
    local_seq: number;
    owner_id: string;
    aggregate_type: AggregateType;
    aggregate_id: string;
    base_revision: number;
    schema_version: number;
    timezone: string;
    payload: string;
    created_at: number;
  }>('SELECT * FROM outbox WHERE owner_id = ? ORDER BY local_seq', [ownerId]);
  return rows.map((r) => ({
    operationId: r.operation_id,
    localSeq: r.local_seq,
    ownerId: r.owner_id,
    aggregateType: r.aggregate_type,
    aggregateId: r.aggregate_id,
    baseRevision: r.base_revision,
    schemaVersion: r.schema_version,
    timezone: r.timezone,
    createdAt: r.created_at,
    payload: JSON.parse(r.payload),
  }));
}
