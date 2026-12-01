// T105 — types shared by every SyncGateway implementation (contracts/sync-gateway.md).

export type SyncAggregateType = 'workout' | 'routine' | 'settings' | 'exercise' | 'goal' | 'bodyweight';
export const SYNC_TYPES: readonly SyncAggregateType[] = ['workout', 'routine', 'settings', 'exercise', 'goal', 'bodyweight'];

export type MutationOp = {
  operationId: string;
  /** Informational only; the cloud uses the authenticated user. */
  ownerId: string;
  aggregateType: SyncAggregateType;
  aggregateId: string;
  baseRevision: number;
  schemaVersion: number;
  timezone: string;
  createdAt: number;
  payload: Record<string, unknown>;
};

export type MutationResult =
  | { status: 'applied' | 'duplicate'; revision: number }
  | { status: 'conflict'; kind: 'revision' | 'active'; revision: number; payload: Record<string, unknown> | null; deleted: boolean }
  | { status: 'rejected'; reason: string };

export type RemoteChange = {
  seq: number;
  aggregateType: SyncAggregateType;
  aggregateId: string;
  revision: number;
  deleted: boolean;
  payload: Record<string, unknown> | null;
};

export type AccountUser = { userId: string; email: string };

export type SyncErrorKind = 'network' | 'auth' | 'server';

/** Failure classes from research R21. `message` is safe to show the lifter. */
export class SyncError extends Error {
  constructor(
    readonly kind: SyncErrorKind,
    message: string,
  ) {
    super(message);
    this.name = 'SyncError';
  }
}
