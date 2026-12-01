---

description: "Task list for P2 accounts and cloud sync"
---

# Tasks: Accounts and Cloud Sync

**Input**: Design documents from `/specs/002-account-sync/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Requested. Constitution Principle VI requires automated tests for sync and server
rules. Cloud SQL is tested in PGlite (research R22).

**Organization**: grouped by user story. Setup tasks cite plan or research decisions
(Constitution v1.1.1); story tasks cite requirements.

## Format: `[ID] [P?] [Story] Description`

All paths are relative to `apps/speckit`. IDs continue after P1 (T001–T078).

---

## Phase 1: Setup

- [X] T101 Install `@supabase/supabase-js` with `npx expo install` and add `.env.example` with placeholder `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (research R14, FR-219)
- [X] T102 [P] Run `npx supabase init` to create `supabase/config.toml` for the local stack (research R22)
- [X] T103 [P] Write `tests/cloud/pgliteHarness.ts`: start PGlite, create the `anon` and `authenticated` roles, stub `auth.users` and `auth.uid()` from a session setting, load every file in `supabase/migrations/`, and expose `as(userId, sql)` (research R22)

## Phase 2: Foundational

- [X] T104 Write the cloud migration `supabase/migrations/20261201000000_p2_sync.sql`: tables, indexes, RLS, revoked writes, `apply_mutation`, `pull_changes` (data-model.md cloud section, research R15–R17)
- [X] T105 [P] Write `src/sync/types.ts` and `src/sync/gateway.ts` per contracts/sync-gateway.md
- [X] T106 Add SQLite migration v2 in `src/data/schema.ts`: `sync_record`, `sync_conflict`, `sync_state`, `profile.account_email` (data-model.md phone section)
- [X] T107 [P] Write `src/sync/fakeGateway.ts`, an in-memory gateway with the contract's rules 1–7 and dev controls `expireSession()` and `changeOnAnotherPhone(type, id, mutate)` (research R22)
- [X] T108 Write `tests/cloud/mutation.test.ts`, failing first: applied, duplicate, operation reused, revision conflict, active conflict, future date in timezone, unknown type, unauthenticated (FR-208, FR-209, SC-202)
- [X] T109 [P] Write `tests/cloud/isolation.test.ts`: user B can read none of user A's rows, and direct inserts are denied for `authenticated` (FR-218, SC-203)
- [X] T110 [P] Write `tests/sync/gatewayContract.test.ts`, running the same cases against `FakeGateway` and a PGlite-backed gateway so both implementations agree (contracts/sync-gateway.md)

**Checkpoint**: the cloud rules are proven in Postgres, and the fake matches them.

---

## Phase 3: User Story 1 — Create an account and keep what I already logged (P1) 🎯 MVP

**Goal**: sign up or sign in, claim the device data, upload it.

**Independent Test**: spec Story 1 (quickstart scenario 2).

- [X] T111 [P] [US1] Write `tests/sync/account.test.ts`, failing first: claim moves workouts, routines, settings and outbox to the account exactly once, renumbers `local_seq`, rewrites the settings aggregate id, and clears device state; a second claim is a no-op (FR-203, SC-205)
- [X] T112 [P] [US1] Write `tests/sync/push.test.ts`, failing first: two device workouts upload after the claim; the queue ends empty; `server_revision` is set; coalescing sends one snapshot per aggregate (FR-207, R19)
- [X] T113 [US1] Implement `src/sync/account.ts`: `claimDeviceData(db, accountId, email)` and `signOutLocal(db, opts)` (research R20, FR-203, FR-205)
- [X] T114 [US1] Implement `src/sync/store.ts`: records, conflicts, state and the derived status rules (data-model.md)
- [X] T115 [US1] Implement the push half of `src/sync/engine.ts` (contracts step 2, FR-207)
- [X] T116 [US1] Implement `src/sync/supabaseGateway.ts` with the R14 client setup and the R21 error mapping (FR-201, FR-202, FR-219)
- [X] T117 [US1] Implement `src/state/sync.tsx` `SyncProvider`: choose the gateway (Supabase when configured; the dev test server only when `__DEV__` and enabled; otherwise none), rebuild the repository on owner change, triggers (foreground, 2 s debounce, manual, retries 5/15/60 s); a known account opens offline from the stored session (FR-204, FR-210, FR-220)
- [X] T118 [US1] Build `src/app/(tabs)/settings/account.tsx` with a sign-up/sign-in form and inline validation, the "not configured" state, and the developer section (test server switch). Link it from Settings (FR-201, FR-202, FR-220)

**Checkpoint**: device data reaches the account.

---

## Phase 4: User Story 2 — See whether my work is uploaded (P2)

**Goal**: six states, automatic upload, failure classes.

**Independent Test**: spec Story 2 (quickstart scenarios 3–4).

- [X] T119 [P] [US2] Write `tests/sync/failures.test.ts`, failing first: 50 changes with every third request failing reach the cloud exactly once and in order; a lost ack retried 3 times gives one record; an auth error sets `needs_sign_in` and keeps the queue; a rejected op marks only its record (SC-201, SC-202, FR-211)
- [X] T120 [P] [US2] Write `tests/sync/status.test.ts`: the status rules for device, waiting, uploaded, needs sign-in and needs attention (FR-216)
- [X] T121 [US2] Finish the engine's error handling and retry outcomes (research R21)
- [X] T122 [US2] Build `src/ui/SyncBadge.tsx` and show it on the active workout, the summary and Train (FR-216)
- [X] T123 [US2] Account screen: email, waiting count, last sync time, "Sync now", status line (FR-217)

---

## Phase 5: User Story 3 — Use two phones without losing either version (P3)

**Goal**: pull the feed, apply remote changes, resolve conflicts.

**Independent Test**: spec Story 3 (quickstart scenario 5).

- [X] T124 [P] [US3] Write `tests/sync/pull.test.ts`, failing first: a remote finished workout appears and feeds "Last time"; a remote deletion removes the record; dirty records are not overwritten; cursor and records commit together (FR-212, FR-213)
- [X] T125 [P] [US3] Write `tests/sync/conflict.test.ts`, failing first: revision conflicts on a workout, a routine and settings keep both versions; keep cloud and keep phone each leave phone and cloud identical after one sync; the workout "keep phone" makes a copy; an unresolved record blocks only itself (FR-214, FR-215, SC-204)
- [X] T126 [US3] Implement `src/sync/apply.ts`: write remote workout, routine and settings snapshots into P1 tables, and delete on a tombstone (FR-213)
- [X] T127 [US3] Implement the pull half and `resolveKeepCloud` / `resolveKeepPhone` in `src/sync/engine.ts` (contracts resolution)
- [X] T128 [US3] Account screen "Needs attention" list, with both versions summarised and the two choices (FR-214)

---

## Phase 6: User Story 4 — Sign out safely (P4)

**Independent Test**: spec Story 4 (quickstart scenario 6).

- [X] T129 [P] [US4] Write `tests/sync/signout.test.ts`: blocked while pending unless discard is confirmed; the device profile is empty after; signing back in shows the account's data; the rest countdown is cleared (FR-205, FR-206)
- [X] T130 [US4] Sign-out flow on the Account screen with the warning and the "Upload first" / "Discard and sign out" choices (FR-205)

---

## Phase 7: Polish

- [X] T131 Run typecheck, lint and all tests; run quickstart scenarios 1–6 on the simulator with the dev test server; try the local Supabase stack if Docker is available; time "Waiting to upload" and "Uploaded" against SC-206; record results and anything unverified in `docs/part3/evidence/p2/README.md` (Constitution VI, SC-206)
- [X] T132 [P] Update `apps/speckit/README.md` with backend setup (three ways to run) and the security notes (FR-219)

---

## Dependencies

- Setup → Foundational → US1 → US2 → US3 → US4 → Polish.
- US2 and US3 reuse the engine from US1. US4 needs only US1.
- Tasks marked [P] within a phase touch different files.
