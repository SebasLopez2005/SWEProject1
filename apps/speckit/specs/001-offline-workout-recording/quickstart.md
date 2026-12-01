# Quickstart: validate P1 offline workout recording

Run guide for proving the slice works. Paths are relative to `apps/speckit`.

## Prerequisites

- macOS with Xcode 26 and the iPhone 17 Pro simulator (iOS 26).
- Node 26 (provides `node:sqlite` for repository tests) and CocoaPods.
- No Supabase or account is needed for P1.

## Setup

```bash
cd apps/speckit
npm ci
npm run catalog:build   # downloads the pinned Free Exercise DB, verifies SHA-256, writes the asset
```

## Automated checks

```bash
npm run typecheck
npm run lint
npm test
```

Expected: all suites pass. Repository tests run the device schema and queries on `node:sqlite`
and cover the record + outbox transaction, resume after reopening the database, undo, snapshots
and finish rules (see [data-model](data-model.md) and [repository contract](contracts/repository.md)).

## Run on the simulator

```bash
LANG=en_US.UTF-8 npx expo run:ios --device "iPhone 17 Pro"
```

Turn on airplane mode in the simulator's network conditions (or disconnect the Mac) before the
scenarios below.

## Validation scenarios

| # | Scenario | Expected | Spec |
| --- | --- | --- | --- |
| 1 | First launch | Unit choice appears before Train | Story 5 #1 |
| 2 | Story 1 independent test: empty workout, Bench / Push-ups / Plank, two sets each | Fields match the type; previous performance shown; one tap records a prefilled set | Story 1, SC-001, SC-003 |
| 3 | Force-close after each set (20 sets), reopen | Resume / Finish now / Discard; 20 of 20 sets present | FR-014, SC-002 |
| 4 | Delete a set, then Undo | Restored in place; numbers correct | FR-008 |
| 5 | Story 2 independent test with "Upper A" | Targets shown, 11 reps recorded against 12, skip, finish confirmation "3 planned sets will be saved as skipped" | Story 2, FR-024 |
| 6 | Rest 90 s: record, close 10 s, reopen; pause, +30 s, resume | Remaining time correct; one countdown | Story 3 |
| 7 | Save as routine "Home Day" with results as targets; log an earlier date | Targets copied; future dates not selectable | Story 4 |
| 8 | Switch kg ↔ lb five times; convert a row | Display matches to one decimal; stored values unchanged | SC-007 |
| 9 | Text size 200 %, repeat scenario 2 | Every action reachable, nothing cut off | SC-006 |
| 10 | 100 % text, active workout | At least two complete set rows per exercise visible | SC-005 |

Save a screenshot per scenario under `docs/part3/evidence/p1/`. Mark a scenario as not verified
in the report if it could not be run.
