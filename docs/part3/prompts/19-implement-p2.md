# Prompt 19 — implement P2 accounts and cloud sync (T101–T132)

- **Command:** `/speckit-implement` on `specs/002-account-sync`, phase by phase.
- **Agent:** Claude Code, Claude Opus 5.5, running without supervision overnight.
- **Date:** 2026-12-01.

## Prompt

```text
/speckit-implement
Implement specs/002-account-sync tasks T101–T132 in order: cloud migration and PGlite harness
first, prove the SQL and the fake gateway agree, then the engine with failing tests first, then
the app (Supabase gateway, SyncProvider, Account screen, badges), then the quickstart scenarios on
the simulator with the development test server. Do not create or restore any cloud project.
```

## What was built

| Tasks | Result |
| --- | --- |
| T101–T103 | `@supabase/supabase-js`, `.env.example` with placeholders, `.env` git-ignored, `supabase init`, PGlite harness with an auth stub. |
| T104 | `supabase/migrations/20261201000000_p2_sync.sql`: tables, RLS, revoked writes, `apply_mutation` (with a per-owner advisory lock so feed order equals commit order), `pull_changes`. |
| T105–T110 | Gateway types and interface. `FakeGateway`. SQLite v2. 13 SQL tests and 8 contract tests (fake and Postgres agree). |
| T111–T115, T119–T121, T124–T127, T129 | Engine with claim, coalesced push with in-flight resend, paged pull, conflicts, sign-out. 31 engine tests, including one against the real SQL. |
| T116–T118, T122–T123, T128, T130 | `SupabaseGateway` (per Expo's current guide), `SyncProvider` with its triggers, Account screen, `SyncBadge` on Train, workout and summary. |
| T131 | Simulator scenarios 1–6 with 12 screenshots (`docs/part3/evidence/p2`). |
| T132 | README backend section. |

Result: 148 tests pass, and 32 of 32 P2 tasks are done.

## Decisions and corrections during implementation

| Item | Decision | Artifact |
| --- | --- | --- |
| A lost reply plus newer local changes would conflict with this phone's own write | Remember the operation in flight per record and resend exactly that one first. | data-model `sync_record.inflight_*`; test SC-202 |
| Every new phone signing in produced a pointless settings conflict | Only a brand-new account takes the phone's settings. Signing in to an existing account keeps the account's settings. | `claimDeviceData({ newAccount })` |
| Feed order across concurrent transactions | Per-owner advisory lock in `apply_mutation`. | migration; research R17 note |
| Cascade deletes never ran in device transactions (since P1) | The expo driver sets `foreign_keys = ON` on its own transaction connection, and migration v3 removes orphans. | research R23 |
| The test server's user ids restarted after a reset | The fake server issues random UUIDs. | `fakeGateway.ts` |
| Demonstrating offline without disabling the Mac's network | Dev-only "Simulate no connection" switch. | Account screen developer section |

## Not verified

A real Supabase project and the local Supabase stack. See the evidence README.
