# Contract: Sync gateway and engine (P2)

The phone talks to the cloud only through `SyncGateway`. Two implementations exist:

- `SupabaseGateway`: production.
- `FakeGateway`: tests, plus the development-only test server.

Both MUST behave identically for the results below. The PGlite tests check the SQL against the
same cases.

## SyncGateway

| Method | Returns | Errors (`SyncError.kind`) |
| --- | --- | --- |
| `signUp(email, password)` | `{ userId, email }`, or `{ needsConfirmation: true }` | `network`, `auth` (message: "already registered" or "weak password") |
| `signIn(email, password)` | `{ userId, email }` | `network`, `auth` (message: "wrong email or password") |
| `currentUser()` | `{ userId, email } \| null` (from the stored session; works offline) | none |
| `signOut()` | void (clears the stored session even when offline) | none |
| `applyMutation(op)` | `MutationResult` | `network`, `auth`, `server` |
| `pullChanges(afterSeq, maxRows)` | `{ changes: RemoteChange[], lastSeq }` | `network`, `auth`, `server` |

### Types

```ts
type MutationOp = {
  operationId: string; ownerId: string;        // ownerId is informational; the cloud uses auth.uid()
  aggregateType: 'workout' | 'routine' | 'settings'; aggregateId: string;
  baseRevision: number; schemaVersion: 1; timezone: string; createdAt: number;
  payload: object;                              // { deleted: true } deletes
};
type MutationResult =
  | { status: 'applied' | 'duplicate'; revision: number }
  | { status: 'conflict'; kind: 'revision' | 'active'; revision: number; payload: object | null; deleted: boolean }
  | { status: 'rejected'; reason: string };
type RemoteChange = { seq: number; aggregateType: string; aggregateId: string;
                      revision: number; deleted: boolean; payload: object | null };
```

### Rules

1. The same `operationId` with the same payload returns the first result, with status
   `duplicate` if it was applied.
2. The same `operationId` with a different payload returns `rejected` with reason
   `operation_reused`.
3. A `baseRevision` that differs from the cloud's current revision returns `conflict` (kind
   `revision`), carrying the cloud snapshot. A new record has current revision 0.
4. An active workout while another active workout exists returns `conflict` (kind `active`).
5. A `workoutDate` after today in `timezone` returns `rejected` with reason `future_date`.
6. An unknown `aggregateType`, a `schemaVersion` other than 1, or a payload that is not an
   object returns `rejected`.
7. `pullChanges` returns only the caller's changes, ordered by `seq`.

## SyncEngine (phone)

`syncOnce()` runs one pass and returns a summary:
`{ uploaded, conflicts, rejected, pulled, outcome: 'ok' | 'offline' | 'needs_sign_in' | 'error' }`.

1. If the owner is `device` or nobody is signed in, return `ok` without doing anything.
2. **Push.** Repeat until the queue holds no sendable work:
   1. Pick the oldest outbox row whose aggregate has no conflict.
   2. Send that aggregate's newest snapshot, with `baseRevision = sync_record.server_revision`
      (R19).
   3. **applied or duplicate:** in one transaction, delete the aggregate's operations with
      `local_seq` up to the one sent, and set `server_revision`.
   4. **conflict or rejected:** write a `sync_conflict` row and continue with other aggregates.
3. **Pull.** Loop `pullChanges(cursor, 200)` until a page has fewer than 200 rows. For each
   change, in one transaction per page:
   - Skip it if `revision ≤ server_revision`.
   - Skip it if the aggregate has outbox rows or a conflict.
   - Otherwise apply the remote snapshot, or delete for a tombstone, and set `server_revision`.

   Then save the cursor.
4. Error handling:
   - `network`: stop, `status = offline`.
   - `auth`: stop, `status = needs_sign_in`.
   - `server`: stop, `status = error`.

   Already-acknowledged work stays acknowledged.
5. Emit the `sync` scope, plus the data scopes of any applied remote changes.

### Resolution

- `resolveKeepCloud(type, id)`: apply the cloud snapshot locally (or delete it for a
  tombstone), drop the aggregate's outbox rows, set `server_revision`, and delete the conflict.
- `resolveKeepPhone(type, id)`:
  - **Workouts:** copy the local workout under new ids (workout, entries, sets) and queue it.
    The copy is marked finished if the original was. Then apply the cloud snapshot to the
    original id.
  - **Routines and settings:** set `server_revision` to the conflict's `remote_revision`, then
    queue a fresh snapshot of the local version.

  In both cases the conflict row is deleted.
- For a `rejected` conflict, the only choice is to discard the local change: same as keep cloud,
  or just drop the outbox rows when there is no cloud copy.
