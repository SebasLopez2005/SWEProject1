# Implementation Plan: Accounts and Cloud Sync

**Branch**: `speckit/18-spec-p2-sync` | **Date**: 2026-12-01 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/002-account-sync/spec.md`

## Summary

Add accounts and two-way sync to the P1 app without changing how recording works. On the phone:
- a SQLite migration v2 adds sync bookkeeping;
- a `SyncEngine` uploads the existing outbox in order (coalesced per record) and pulls the
  account's change feed;
- signing in claims the device data once;
- conflicts keep both versions until the lifter chooses.

In the cloud, one Supabase migration creates an owner-scoped snapshot table, receipts, a change
feed, RLS, and two RPC functions. The SQL is tested in PGlite, and the engine is tested against
both a TypeScript fake and PGlite. Details: [research.md](research.md),
[data-model.md](data-model.md), [contracts/](contracts), [quickstart.md](quickstart.md).

## Technical Context

**Language/Version**: TypeScript (strict); SQL (Postgres 17 dialect, the version Supabase runs).

**Primary Dependencies**: everything from P1, plus `@supabase/supabase-js` 2.120. Dev only:
`@electric-sql/pglite` 0.6.1 and the `supabase` CLI 3.4 (through npx, for the local stack).

**Storage**:
- Phone: SQLite v2 (`sync_record`, `sync_conflict`, `sync_state`, `profile.account_email`).
- Cloud: Postgres tables `sync_record`, `sync_receipt`, `sync_change`.

**Testing**: Vitest. Cloud SQL runs in PGlite. The engine runs against `FakeGateway` and a
PGlite gateway. Simulator scenarios use the development test server, or the local stack when
Docker runs.

**Target Platform**: iOS 26, the same as P1.

**Project Type**: mobile app plus a hosted backend expressed as SQL migrations. There is no
custom server.

**Performance Goals**: "Waiting to upload" within 1 s of a change. Upload within 5 s of
reachability while active (SC-206). One round trip per changed record (R19).

**Constraints**:
- Recording never waits for the network (Constitution II).
- No secret keys on the phone (FR-219).
- No cloud project is created by the agent (assumption in spec).

**Scale/Scope**: one or two phones per lifter, hundreds of records. The feed page size is 200.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Gate | Pre-research | Post-design |
| --- | --- | --- | --- |
| I. Design is the baseline | Cites FW-09, SCOPE, CONTRACTS sync 1–8 | Pass | Pass: R16–R21 map to CONTRACTS steps 4–8 |
| II. Offline-first durability | Recording unchanged; six save states; nothing lost on failure | Pass: FR-207, FR-211, FR-216 | Pass: the outbox is deleted only after an ack (contract step 2.3); status rules in the data model |
| III. Owner isolation and server integrity | RLS, revoke writes, checked RPC, no secrets | Pass: FR-206, FR-218, FR-219 | Pass: `auth.uid()` only; `SECURITY DEFINER` with an empty `search_path`; PGlite isolation test (SC-203) |
| IV. Exact units and dates | Snapshots carry units and dates unchanged; future-date check in the declared timezone | Pass | Pass: R16 step 4 |
| V. Fast, native, accessible | Sync never blocks the UI; status labels have screen-reader text | Pass | Pass: background engine; scoped `sync` event |
| VI. Verified before claimed | Tests for SQL and engine; live Supabase reported unverified until configured | Pass | Pass: R22 |
| VII. From scratch, priority slices | P2 only; no code from the Part 2 apps | Pass | Pass |

No violations; Complexity Tracking is empty.

## Project Structure

### Documentation (this feature)

```text
specs/002-account-sync/
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/sync-gateway.md
└── tasks.md            (from /speckit-tasks)
```

### Source Code (additions to `apps/speckit`)

```text
supabase/
├── config.jsonc                                 # local stack (supabase init; CLI 3.4 writes .jsonc)
└── migrations/20261201000000_p2_sync.sql        # tables, RLS, apply_mutation, pull_changes
src/
├── data/schema.ts                               # + migration v2
├── sync/
│   ├── types.ts                                 # MutationOp, MutationResult, RemoteChange, SyncError
│   ├── gateway.ts                               # SyncGateway interface
│   ├── fakeGateway.ts                           # in-memory implementation (tests + dev server)
│   ├── supabaseGateway.ts                       # supabase-js implementation
│   ├── store.ts                                 # sync_record / sync_conflict / sync_state SQL, status rules
│   ├── apply.ts                                 # write a remote snapshot into P1 tables
│   ├── engine.ts                                # syncOnce, resolve*, coalescing push, paged pull
│   └── account.ts                               # claim device data, sign-out rules
├── state/sync.tsx                               # SyncProvider: triggers (foreground, debounce, manual, retry)
├── app/(tabs)/settings/account.tsx              # sign up / in, status, attention list, sign out
└── ui/SyncBadge.tsx                             # the six-state label
tests/
├── cloud/pgliteHarness.ts  cloud/*.test.ts      # SQL in PGlite
└── sync/*.test.ts                               # engine against FakeGateway and PGlite
.env.example                                     # placeholders only
```

**Structure Decision**: sync lives in `src/sync`, next to `src/data`. The repository stays the
only writer of P1 tables during normal use. `sync/apply.ts` is the single other writer, and it
runs only inside the engine's transactions.

## Complexity Tracking

None.
