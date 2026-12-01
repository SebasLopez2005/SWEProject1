// T113 — owner switching on the phone (research R20, FR-203, FR-205, FR-206).
import type { SqlDriver } from '../data/driver';
import { RepositoryError } from '../data/repository';
import { appendOperation, type OutboxDeps } from '../data/outbox';
import { loadRoutines, routinePayload } from '../data/routines';
import { normalizeName } from '../domain/validation';

export const DEVICE_OWNER = 'device';

export type Profile = { ownerId: string; ownerKind: 'device' | 'account'; email: string | null };

export async function getProfile(db: SqlDriver): Promise<Profile> {
  const p = await db.get<{ owner_id: string; owner_kind: 'device' | 'account'; account_email: string | null }>(
    'SELECT owner_id, owner_kind, account_email FROM profile WHERE id = 1',
  );
  if (!p) throw new RepositoryError('NOT_FOUND', 'Profile missing.');
  return { ownerId: p.owner_id, ownerKind: p.owner_kind, email: p.account_email };
}

/**
 * Makes `accountId` the phone's owner. Device-owned records and their pending changes move to the
 * account in the same transaction; each record is claimed once because afterwards it belongs to
 * the account (FR-203). Another account's records are never touched (FR-206).
 */
export async function claimDeviceData(
  db: SqlDriver,
  deps: OutboxDeps,
  accountId: string,
  email: string,
  opts: { newAccount?: boolean } = {},
): Promise<{ claimed: number }> {
  if (accountId === DEVICE_OWNER) throw new RepositoryError('VALIDATION', 'Invalid account.');
  return db.transaction(async (tx) => {
    const deviceActive = await tx.get<{ id: string }>("SELECT id FROM workout WHERE owner_id = ? AND state = 'active'", [DEVICE_OWNER]);
    const accountActive = await tx.get<{ id: string }>("SELECT id FROM workout WHERE owner_id = ? AND state = 'active'", [accountId]);
    if (deviceActive && accountActive) {
      throw new RepositoryError('VALIDATION', 'This account already has a workout in progress on this phone. Finish or discard the current workout first.');
    }

    const counted = await tx.get<{ n: number }>(
      `SELECT (SELECT COUNT(*) FROM workout WHERE owner_id = ?) + (SELECT COUNT(*) FROM routine WHERE owner_id = ?) AS n`,
      [DEVICE_OWNER, DEVICE_OWNER],
    );

    // Routine names are unique per owner; a device routine that clashes with one the account
    // already has here gets a suffix, and its new name is queued (FR-019 stays true).
    const renamed: string[] = [];
    const deviceRoutines = await tx.all<{ id: string; name: string }>('SELECT id, name FROM routine WHERE owner_id = ?', [DEVICE_OWNER]);
    for (const r of deviceRoutines) {
      let name = r.name;
      for (let n = 2; await tx.get('SELECT 1 FROM routine WHERE owner_id = ? AND name_key = ?', [accountId, normalizeName(name)]); n++) {
        name = `${r.name.slice(0, 55)} (${n})`;
      }
      if (name !== r.name) {
        await tx.run('UPDATE routine SET name = ?, name_key = ? WHERE id = ?', [name, normalizeName(name), r.id]);
        renamed.push(r.id);
      }
    }

    await tx.run('UPDATE workout SET owner_id = ? WHERE owner_id = ?', [accountId, DEVICE_OWNER]);
    await tx.run('UPDATE routine SET owner_id = ? WHERE owner_id = ?', [accountId, DEVICE_OWNER]);
    // Custom exercises were missing here since P3 (found in P5): they stayed on the device owner
    // and disappeared from owner-scoped search after sign-in.
    await tx.run('UPDATE exercise SET owner_id = ? WHERE owner_id = ? AND custom = 1', [accountId, DEVICE_OWNER]);
    await tx.run('UPDATE goal SET owner_id = ? WHERE owner_id = ?', [accountId, DEVICE_OWNER]);
    await tx.run('UPDATE bodyweight SET owner_id = ? WHERE owner_id = ?', [accountId, DEVICE_OWNER]);

    const accountSettings = await tx.get('SELECT 1 FROM settings WHERE owner_id = ?', [accountId]);
    // Only a brand-new account takes this phone's settings; an existing account keeps its own,
    // which arrive with the next pull (avoids a pointless settings conflict per new phone).
    if (!opts.newAccount && !accountSettings) {
      await tx.run("DELETE FROM outbox WHERE owner_id = ? AND aggregate_type = 'settings'", [DEVICE_OWNER]);
    }
    if (accountSettings) {
      // The account's own settings win; the device's pending settings changes are dropped.
      await tx.run("DELETE FROM outbox WHERE owner_id = ? AND aggregate_type = 'settings'", [DEVICE_OWNER]);
      await tx.run('DELETE FROM settings WHERE owner_id = ?', [DEVICE_OWNER]);
    } else {
      await tx.run('UPDATE settings SET owner_id = ? WHERE owner_id = ?', [accountId, DEVICE_OWNER]);
      await tx.run("UPDATE outbox SET aggregate_id = ? WHERE owner_id = ? AND aggregate_type = 'settings'", [accountId, DEVICE_OWNER]);
    }

    const max = await tx.get<{ s: number | null }>('SELECT MAX(local_seq) AS s FROM outbox WHERE owner_id = ?', [accountId]);
    await tx.run('UPDATE outbox SET owner_id = ?, local_seq = local_seq + ? WHERE owner_id = ?', [accountId, max?.s ?? 0, DEVICE_OWNER]);

    for (const id of renamed) {
      const [r] = await loadRoutines(tx, accountId, id);
      if (r) await appendOperation(tx, deps, { ownerId: accountId, aggregateType: 'routine', aggregateId: id, baseRevision: 0, payload: routinePayload(r) });
    }

    // A settings row for the account must exist (it is the account's settings aggregate).
    await tx.run('INSERT OR IGNORE INTO settings (owner_id, unit) SELECT ?, unit FROM settings WHERE owner_id = ?', [accountId, DEVICE_OWNER]);
    await tx.run('INSERT OR IGNORE INTO sync_state (owner_id) VALUES (?)', [accountId]);
    await tx.run("UPDATE profile SET owner_id = ?, owner_kind = 'account', account_email = ? WHERE id = 1", [accountId, email]);
    await tx.run('UPDATE device_state SET rest_set_id = NULL, rest_deadline_at = NULL, rest_remaining_ms = NULL, undo_snapshot = NULL WHERE id = 1');
    return { claimed: counted?.n ?? 0 };
  });
}

/** Pending and unresolved work that sign-out would lose (FR-205). */
export async function unsyncedCount(db: SqlDriver, ownerId: string): Promise<number> {
  const r = await db.get<{ n: number }>(
    `SELECT COUNT(*) AS n FROM (
       SELECT aggregate_type, aggregate_id FROM outbox WHERE owner_id = ?
       UNION SELECT aggregate_type, aggregate_id FROM sync_conflict WHERE owner_id = ?)`,
    [ownerId, ownerId],
  );
  return r?.n ?? 0;
}

/**
 * Returns the phone to the empty device profile. With unsynced work it refuses unless `discard`
 * is set; discarding removes this account's local copy entirely so the next sign-in downloads
 * the cloud version again instead of showing changes that were never uploaded (FR-205).
 */
export async function signOutLocal(db: SqlDriver, opts: { discard?: boolean } = {}): Promise<void> {
  const profile = await getProfile(db);
  if (profile.ownerKind !== 'account') return;
  const owner = profile.ownerId;
  const unsynced = await unsyncedCount(db, owner);
  if (unsynced > 0 && !opts.discard) {
    throw new RepositoryError(
      'NEEDS_CONFIRMATION',
      `${unsynced} ${unsynced === 1 ? 'change has' : 'changes have'} not been uploaded and would be lost.`,
    );
  }
  await db.transaction(async (tx) => {
    if (unsynced > 0) {
      await tx.run('DELETE FROM workout WHERE owner_id = ?', [owner]);
      await tx.run('DELETE FROM routine WHERE owner_id = ?', [owner]);
      await tx.run('DELETE FROM goal WHERE owner_id = ?', [owner]);
      await tx.run('DELETE FROM bodyweight WHERE owner_id = ?', [owner]);
      await tx.run('DELETE FROM exercise WHERE owner_id = ? AND custom = 1', [owner]);
      await tx.run('DELETE FROM outbox WHERE owner_id = ?', [owner]);
      await tx.run('DELETE FROM sync_conflict WHERE owner_id = ?', [owner]);
      await tx.run('DELETE FROM sync_record WHERE owner_id = ?', [owner]);
      await tx.run('UPDATE sync_state SET cursor = 0 WHERE owner_id = ?', [owner]);
    }
    // Keep unit and text size on the device so onboarding does not reappear.
    await tx.run(
      `INSERT OR REPLACE INTO settings (owner_id, unit, show_equivalent, text_scale, default_rest_s)
       SELECT ?, unit, show_equivalent, text_scale, default_rest_s FROM settings WHERE owner_id = ?`,
      [DEVICE_OWNER, owner],
    );
    await tx.run('INSERT OR IGNORE INTO settings (owner_id) VALUES (?)', [DEVICE_OWNER]);
    await tx.run("UPDATE profile SET owner_id = ?, owner_kind = 'device', account_email = NULL WHERE id = 1", [DEVICE_OWNER]);
    await tx.run('UPDATE device_state SET rest_set_id = NULL, rest_deadline_at = NULL, rest_remaining_ms = NULL, undo_snapshot = NULL WHERE id = 1');
  });
}

/** Signing back in to an account whose data is already on this phone (FR-206). */
export async function switchToAccount(db: SqlDriver, deps: OutboxDeps, accountId: string, email: string) {
  return claimDeviceData(db, deps, accountId, email, { newAccount: false });
}
