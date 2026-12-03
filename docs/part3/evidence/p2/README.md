# P2 evidence — accounts and cloud sync

All runs on the iPhone 17 Pro simulator (iOS 26.5) in a development build, using the
development test server (`FakeGateway`, gated on `__DEV__`). No Supabase project was created or
restored: that needs the owner's approval because of cost and external changes.

## Automated checks

- `npm run typecheck` and `npm run lint` are clean.
- `npm test`: 27 files, 148 tests.
- **Cloud SQL in Postgres (PGlite).** `tests/cloud/mutation.test.ts` and
  `tests/cloud/isolation.test.ts` (13 tests) cover:
  - receipts, duplicates and reused operation ids;
  - revision and active-workout conflicts;
  - the future-date check in the declared timezone;
  - unknown types and schema versions;
  - tombstones and unauthenticated callers;
  - isolation between users (SC-203);
  - revoked direct insert, update and delete for app roles (FR-218).
- **Contract.** `tests/sync/gatewayContract.test.ts` runs the same 4 cases against
  `FakeGateway` and the PGlite-backed gateway. Both give identical results.
- **Engine.**
  - `account`: claim exactly once (SC-205).
  - `push`: coalesced, one snapshot per record.
  - `failures`: 50 changes with every third request failing arrive exactly once and in order
    (SC-201). A lost acknowledgement retried 3 times, plus a newer local change, gives
    revisions 1 and 2 and no self-conflict (SC-202). Expired credentials and per-record
    rejection are also covered.
  - `status`: the six states.
  - `pull`: remote workouts feed "Last time"; tombstones apply; dirty records are kept.
  - `conflict`: routines, workout copies and settings (SC-204); an unresolved record blocks only
    itself.
  - `signout` and `engineOnPostgres`: two phones against the real SQL.

## Simulator scenarios (quickstart.md)

| # | Result | Screenshot |
| --- | --- | --- |
| 1 | No configuration: Settings shows "Cloud sync isn't set up in this build". Logging is unaffected. | `01-settings-not-configured.png` |
| — | The Account form with the dev test server on. Inline validation for email and password. | `02-account-form-test-server.png`, `03-validation.png` |
| 2 | Sign-up with 37 device workouts, 2 routines and settings. All claimed and uploaded in one sync ("Everything is uploaded"). The database showed 0 queued, 40 records and cursor 40. | `04-signed-up-uploaded.png` |
| 4 | The test server was lost (app refresh), so the app showed "Needs sign-in — changes are kept on this phone" and deleted nothing. | `05-needs-sign-in.png` |
| 6a | Sign-out with nothing pending returns to an empty device profile. | `06-signed-out.png` |
| 3 | "Simulate no connection" on, set recorded: "Saved · Waiting to upload", and Account shows "1 waiting to upload (no connection)". Connection back on: "Everything is uploaded". | `07-waiting-offline.png`, `08-account-offline.png`, `09-uploaded-after-reconnect.png` |
| 5 | "Change on another phone" edited the active workout in the cloud, then a set was recorded here. The upload kept both versions: "Needs attention" on the workout, plus a conflict card with "Keep this phone's as a copy" / "Keep the cloud's". Choosing "copy" kept the original as the cloud version and saved this phone's version as a finished copy with its 2 sets, queued for upload (checked in the database). | `10-needs-attention.png`, `11-conflict-card.png` |
| 6b | Sign-out with one change waiting showed "1 change has not been uploaded and would be lost" with "Discard and sign out" / "Upload first". Discard returned to the device profile, keeping the unit setting. | `12-signout-warning.png` |

## Defect found and fixed during this run

The first "Keep this phone's" attempt failed with `UNIQUE constraint failed: entry.id`.

- **Cause.** expo-sqlite's `withExclusiveTransactionAsync` opens a new connection per
  transaction. `PRAGMA foreign_keys` is per connection, so `ON DELETE CASCADE` never ran inside
  device transactions. That was true since P1, and the simulator database already held one
  orphan entry from an earlier discard. The node test driver always had foreign keys on, so tests
  could not see it.
- **Fix.** `src/data/expoDriver.ts` opens the transaction connection itself, sets
  `foreign_keys = ON` and `busy_timeout`, then runs `BEGIN IMMEDIATE`. SQLite migration v3 deletes
  existing orphan rows. After relaunch, `user_version` was 3 and orphans were 0, and the same
  resolution succeeded.

## Not verified

- **A real Supabase project** (Auth, network transport). It needs the owner to create or restore
  a project and set `.env`.
- **The Supabase local stack.** Docker was started. `supabase start` was still pulling images when
  this was written, and two other local stacks from other projects (`repwise-claude`,
  `formwork-attempt3`) restarted with Docker and occupy the default ports.
- **Two physical phones.** Two-phone behavior is covered by the engine tests, including
  `engineOnPostgres`, and by the dev "Change on another phone" control.
- **SC-206 timing on a device.** On the simulator, "Waiting to upload" appeared immediately and
  "Uploaded" appeared within about 2 s of reconnecting (debounce plus sync). Not measured
  precisely.

## Hosted Supabase project (December 2, 2026)

At the owner's request, the Part 2 project **repwise-claude** (`chazdxtlttcotisfoopd`, us-east-2,
Free plan) is reused for Part 3. That app is no longer needed.

1. **Restored** from paused. On the Free plan this costs nothing.
2. **Archived, not deleted.** Every Part 2 table and function moved from `public` into a
   `repwise_archive` schema (migration `archive_part2_repwise_schema`). The archive is not exposed
   to the API, and the project had 0 auth users.
3. **Applied** the three migrations from `supabase/migrations`, unchanged: `p2_sync`,
   `p3_exercise`, `p5_types`.
4. **Security advisor** reports two intended findings:
   - `sync_aggregate_type` denies all access by default.
   - `apply_mutation` is the single checked write path, run as `SECURITY DEFINER`.
5. **Live test** passes: `LIVE_SUPABASE=1 npx vitest run tests/cloud/live.test.ts`. It uses the
   same supabase-js calls as `SupabaseGateway` and checks:
   - sign-up (auto-confirm is on);
   - applied, then duplicate, then a revision conflict;
   - an unknown type rejected;
   - the caller's feed;
   - another user seeing nothing;
   - direct inserts refused;
   - anonymous RPC refused.

   It created two test accounts on the reserved `example.test` domain.
6. **Release build** made with the project URL and publishable key in the git-ignored `.env`.
   Profile → Back up and sync now offers account creation against the real project
   (`13-release-live-account-screen.png`).
7. **In-app sign-up and sync.** The owner created the account `sim-demo@example.test` in the
   Release build on the simulator. The app reported "Everything is uploaded"
   (`14-release-live-signup-uploaded.png`), and the outbox on the phone was empty. In the hosted
   database that account owns 30 workout, 1 settings, 1 exercise, 1 goal and 2 bodyweight records,
   matching the 30 workouts on the phone.
