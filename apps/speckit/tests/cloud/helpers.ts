// Shared helpers for the cloud SQL tests.
import { randomUUID } from 'node:crypto';
import type { Cloud } from './pgliteHarness';
import type { MutationOp, MutationResult, RemoteChange } from '../../src/sync/types';

export const userA = '11111111-1111-4111-8111-111111111111';
export const userB = '22222222-2222-4222-8222-222222222222';

export function op(partial: Partial<MutationOp> = {}): MutationOp {
  return {
    operationId: randomUUID(),
    ownerId: 'ignored',
    aggregateType: 'routine',
    aggregateId: randomUUID(),
    baseRevision: 0,
    schemaVersion: 1,
    timezone: 'UTC',
    createdAt: 1,
    payload: { name: 'Upper A', items: [] },
    ...partial,
  };
}

export async function apply(cloud: Cloud, user: string | null, o: MutationOp): Promise<MutationResult> {
  return cloud.as(user, async (db) => {
    const r = await db.query<{ r: MutationResult }>('select public.apply_mutation($1::jsonb) as r', [JSON.stringify(o)]);
    return r.rows[0].r;
  });
}

export async function pull(cloud: Cloud, user: string, after = 0, max = 200): Promise<RemoteChange[]> {
  return cloud.as(user, async (db) => {
    const r = await db.query<{ seq: string | number; aggregate_type: string; aggregate_id: string; revision: number; deleted: boolean; payload: Record<string, unknown> | null }>(
      'select * from public.pull_changes($1, $2)',
      [after, max],
    );
    return r.rows.map((x) => ({
      seq: Number(x.seq),
      aggregateType: x.aggregate_type as RemoteChange['aggregateType'],
      aggregateId: x.aggregate_id,
      revision: x.revision,
      deleted: x.deleted,
      payload: x.payload,
    }));
  });
}
