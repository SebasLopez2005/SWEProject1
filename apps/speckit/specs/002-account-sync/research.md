# Research: Accounts and Cloud Sync (P2)

Decisions for [plan.md](plan.md). Each one lists its rationale and the alternatives rejected.
These numbers continue P1's (R1–R13), so references stay unique across the project.

## R14. Cloud backend and client library

- **Decision:** Supabase (Auth with email/password, Postgres, RLS, RPC), as the design selected
  (SCOPE.md). The client uses `@supabase/supabase-js` 2.120 with the storage Expo's Supabase
  guide recommends: `import 'expo-sqlite/localStorage/install'`, `storage: localStorage`,
  `persistSession: true`, `autoRefreshToken: true`, `detectSessionInUrl: false`. Auto-refresh
  starts and stops with `AppState`. No URL polyfill is needed on Expo (the guide says so).
- **Rationale:** the guide was checked on 2026-12-01. `expo-sqlite` is already a dependency,
  so session storage adds nothing new.
- **Alternatives rejected:** AsyncStorage (an extra native module); SecureStore (a 2 KB value
  limit, while Supabase sessions are larger); a custom server (the design says RPC functions are
  enough).

## R15. One cloud table of record snapshots

- **Decision:** the cloud stores each owner's current snapshot of an aggregate in one table:
  `sync_record(owner_id, aggregate_type, aggregate_id, revision, payload jsonb, deleted,
  updated_at)`. The aggregate types are `workout`, `routine` and `settings`; later slices add
  theirs to the same check list. Receipts live in `sync_receipt` and the ordered feed in
  `sync_change`.
- **Rationale:** the phone already sends whole-aggregate snapshots (P1 outbox schema). Storing
  them whole keeps the RPC small and lets P3–P5 add record types with a one-line migration. The
  RPC validates the invariants the phone cannot be trusted with: owner, type, revision, the
  future date, and one active workout.
- **Alternatives rejected:** normalised tables per entity (workout, entry, set) mirroring SQLite.
  That means about 4× the SQL, and every later slice would need table and RPC changes. Since no
  server-side reporting needs per-set rows, it adds work without benefit.

## R16. The mutation function (`apply_mutation`)

- **Decision:** `apply_mutation(op jsonb) returns jsonb` is `SECURITY DEFINER` with
  `search_path = ''`. Only the `authenticated` role may execute it. It runs these steps in order:
  1. Read `auth.uid()`. If it is null, reject.
  2. Look up the receipt for `(uid, operationId)`. With the same payload hash, return the stored
     result. With a different hash, reject `operation_reused`.
  3. Validate the aggregate type, `schemaVersion = 1`, and that the payload is an object.
  4. For a workout: reject a `workoutDate` later than today in the operation's declared
     `timezone`.
  5. Lock the current row `FOR UPDATE`. If `baseRevision` differs from the current revision,
     the result is `conflict` with the cloud snapshot.
  6. For an active workout: if another non-deleted active workout exists for this owner, the
     result is `conflict` (kind `active`).
  7. Otherwise upsert with `revision + 1`, append a feed row, and store the receipt. All of this
     is one transaction.
- **Rationale:** this is CONTRACTS.md step 4–5 nearly word for word. The owner id is never read
  from the payload.
- **Alternatives rejected:** direct table writes under RLS (they cannot enforce revisions or
  receipts atomically); last-write-wins upserts (forbidden by step 7).

## R17. Reading: RLS plus a paged feed (`pull_changes`)

- **Decision:** RLS on all three tables allows `select` where `owner_id = auth.uid()`.
  Insert, update and delete are revoked from `anon` and `authenticated`.
  `pull_changes(after_seq bigint, max_rows int)` (`SECURITY INVOKER`, so RLS applies) returns
  feed rows with `seq > after_seq`, up to `max_rows` (default 200), ordered by `seq`. The rows
  are bounded by the highest `seq` visible when the call started.
- **Rationale:** CONTRACTS step 6. The phone applies one page and stores the cursor in one
  local transaction.
- **Alternatives rejected:** Realtime subscriptions (not needed with foreground sync, and they
  add connection state); timestamps as cursors (not monotonic across transactions).

## R18. Phone-side sync state

- **Decision:** a SQLite migration v2 adds three tables:
  - `sync_record` (owner, type, id, `server_revision`): the last revision the cloud
    acknowledged or sent.
  - `sync_conflict` (owner, type, id, kind, reason, the cloud payload and revision,
    `created_at`).
  - `sync_state` (owner, `cursor`, `last_synced_at`, `status`, `last_error`).

  The outbox `base_revision` written by P1 is ignored at upload. The engine sends the current
  `server_revision` instead, which is CONTRACTS step 5's "rebase onto the returned revision".
- **Rationale:** P1 wrote `base_revision = 0` before any server existed. Reading the known
  revision at send time is always current, and a single table serves every aggregate type.
- **Alternatives rejected:** a revision column per table (settings has none, and each new slice
  would need one).

## R19. Coalescing the queue on upload

- **Decision:** the engine always sends for the aggregate that owns the oldest pending
  operation, but sends that aggregate's newest snapshot, under the newest operation id. On
  acknowledgement it deletes every pending operation of that aggregate up to and including the
  one sent. Operations recorded while the upload was in flight stay queued.
- **Rationale:** a 20-set workout writes about 25 snapshots. The cloud only keeps the current
  one, so sending the intermediate ones is pure latency (SC-206). Cross-record order still
  follows the oldest operation, so a routine created before a workout that uses it uploads
  first.
- **Alternatives rejected:** sending every snapshot (25 round trips per workout); merging
  operations at write time (that would break P1's immutable-snapshot rule).

## R20. Owner switching on the phone

- **Decision:**
  - **Sign-in.** If the profile owner is `device`, one transaction reassigns every device row
    to the account: workouts, routines, outbox entries, and the settings aggregate id. If the
    account already has a settings row on this phone, the device's settings are dropped. Outbox
    sequence numbers are renumbered after the account's existing ones. The profile row then
    records the account and `owner_kind = account`, and device state (rest, undo) is cleared.
  - **Sign-out.** Allowed only with an empty queue and no conflicts, unless discarding is
    confirmed. The profile returns to `device`, and the device settings are copied from the
    account's (unit, text size) so onboarding does not reappear.
  - **Reopening.** The session rebuilds the repository whenever the profile owner changes.
- **Rationale:** FR-203, FR-205 and FR-206. The repository is already owner-scoped (P1 used
  `owner_id` everywhere), so switching the profile is enough to isolate accounts.
- **Alternatives rejected:** a separate SQLite file per account (more moving parts, and the
  catalog would be duplicated).

## R21. Failure classes and retry

- **Decision:** the gateway maps errors to three kinds:
  - `network`: fetch failed or timed out (Supabase `FetchError`).
  - `auth`: HTTP 401, an expired JWT, or `not_authenticated`.
  - `server`: anything else.

  Operation results are `applied`, `duplicate` (treated as applied), `conflict` and `rejected`.
  `rejected` and `conflict` mark only their aggregate. `network` and `server` stop this sync run
  and schedule retries at 5 s, 15 s, then 60 s while the app is active. `auth` sets
  `needs_sign_in` and stops until the next sign-in.
- **Rationale:** CONTRACTS step 8. The retry steps are bounded, so the app never loops forever.

## R22. Testing without a live project

- **Decision:**
  - **SQL tests.** The migration runs in `@electric-sql/pglite` (Postgres compiled to WASM) in
    Vitest. A small `auth` schema stub provides `auth.uid()` from a session setting, and the
    roles `anon` and `authenticated` are created. The tests call `apply_mutation` and
    `pull_changes` as two different users and check isolation, receipts, revisions and conflicts
    (SC-201–SC-203).
  - **Engine tests.** The sync engine runs against an in-memory `FakeGateway` that implements
    the same rules in TypeScript, and against PGlite through a thin adapter, so both
    implementations of the contract are exercised.
  - **App demo.** A development-only "test server" switch uses `FakeGateway` in the app, gated
    on `__DEV__`.
- **Rationale:** no Supabase project could be created or restored without the owner's approval
  (cost and external changes). PGlite runs the real migration SQL, so the server logic is
  tested, not mocked. Only Auth and network transport remain unverified until a project is
  configured.
- **Local stack, attempted second:** the Supabase CLI local stack (`supabase start` in Docker)
  runs real Auth on the Mac with no cloud and no cost. It is used when Docker is available. PGlite
  remains the always-available path for CI and tests.
- **Alternatives rejected:** a mocked RPC only (it would leave the SQL untested).

## R23. Device transactions and foreign keys (added during T127)

- **Finding:** expo-sqlite's `withExclusiveTransactionAsync` runs each transaction on a new
  connection. `PRAGMA foreign_keys` is per connection and is ignored inside a transaction, so
  cascades never ran in device transactions. That was true since P1, and orphan entries were
  found on the simulator.
- **Decision:** the expo driver opens the transaction connection itself, sets
  `foreign_keys = ON` and `busy_timeout = 5000`, then runs `BEGIN IMMEDIATE`. SQLite migration v3
  removes existing orphans.
- **Why tests missed it:** the `node:sqlite` driver uses one connection with foreign keys on. The
  device-only behaviour is recorded here, and Constitution VI's rule to verify on the simulator is
  what caught it.
