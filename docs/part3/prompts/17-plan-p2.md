# Prompt 17 — plan for P2

- **Command:** `/speckit-plan` (SpecKit 1.4.5) on `specs/002-account-sync`, after
  `setup-plan.sh` copied the template, which was committed first so the diff shows only our
  content.
- **Agent:** Claude Code, Claude Opus 5.5, running without supervision overnight.
- **Date:** 2026-12-01.

## Full prompt

```text
/speckit-plan
Plan P2 inside the existing apps/speckit Expo app. Backend: Supabase as selected in SCOPE.md
(Auth email/password, Postgres, RLS, RPC); follow Expo's current Supabase guide for the client
instead of assuming. Reuse the P1 outbox as the upload queue; do not change how recording works.
The cloud function must implement CONTRACTS.md sync steps 4-8 (receipts, revisions, feed with
cursor, tombstones, conflicts that keep both versions) and "Storage and authorization" (default
deny, revoked writes, SECURITY DEFINER with fixed search_path, auth.uid() only).
No cloud project can be created without the owner, so the SQL must be testable locally and the
engine testable against more than one implementation of the gateway.
Fill the Constitution Check for all seven principles before and after design.
```

## Context added and why

| Context | Why |
| --- | --- |
| "Follow Expo's current Supabase guide" | Supabase session storage on React Native changes often. The agent fetched the guide and found `expo-sqlite/localStorage/install` and that no URL polyfill is needed (R14). |
| Reuse the P1 outbox | P1 promised the outbox would be uploadable unchanged. The plan has to keep that promise. |
| CONTRACTS.md steps and the storage section | The server rules were designed in deliverable 2. Citing them keeps the RPC from weakening them. |
| "Testable locally" | No live project was available. Research R22 chose PGlite (real Postgres in WASM) for the SQL, and a TypeScript fake for engine tests and demos. |

## What the plan produced

| Artifact | Contents |
| --- | --- |
| `plan.md` | Technical context, Constitution Check 7/7 before and after design, source layout under `src/sync` and `supabase/`. |
| `research.md` | R14–R22: Supabase client setup, one snapshot table, the mutation function, the paged feed with RLS, phone-side sync tables, per-record coalescing, owner switching, failure classes, local testing. |
| `data-model.md` | SQLite v2 tables, derived status rules, cloud tables and grants, per-record state transitions. |
| `contracts/sync-gateway.md` | The gateway interface both implementations must follow, the engine's algorithm, conflict resolution. |
| `quickstart.md` | Automated checks, the three ways to run (real project, local stack, dev test server), six scenarios. |

## Decisions worth calling out

- **One cloud table of snapshots** instead of normalised tables (R15). Later slices add record
  types without server changes.
- **Coalescing on upload** (R19). It sends the newest snapshot per record, so a whole workout
  takes one round trip.
- **Verification found Docker installed but not running.** The agent started Docker Desktop
  to try the Supabase local stack as a second verification path, which has no cloud and no cost.
