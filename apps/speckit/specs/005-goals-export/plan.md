# Implementation Plan: Goals, Export, Bodyweight, Reminders and Warm-ups

**Branch**: `speckit/24-spec-p5` | **Date**: 2026-12-01 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/005-goals-export/spec.md`

## Summary

P5 adds:
- two record types, goals and bodyweight readings, in SQLite v6 with sync on phone and cloud;
- settings fields for the bodyweight target, reminders and the rest alert;
- a pure CSV export shared through the iOS share sheet;
- a notification scheduler that owns every OS request id;
- warm-up sets as the `warmup` phase of `set_row`.

New screens sit in Profile: Goals, Bodyweight, Export, Reminders. Details:
[research.md](research.md) (R37–R44), [data-model.md](data-model.md),
[contracts/](contracts), [quickstart.md](quickstart.md).

## Technical Context

**Language/Version**: TypeScript (strict); SQL (Postgres 17).

**Primary Dependencies**: P1–P4, plus `expo-notifications` and `expo-file-system`, installed with
`npx expo install`. One development-client rebuild. Sharing uses React Native's built-in
`Share` with a file URL (R40).

**Storage**: SQLite v6 (`goal`, `bodyweight`, settings columns, `set_row.phase` allows `warmup`,
`device_state` notification ids). Cloud migration `20261203000000_p5_types.sql` adds `goal` and
`bodyweight` to `sync_aggregate_type`.

**Testing**: Vitest for goal evaluation (SC-501), unit display (SC-502), CSV output parsed back
(SC-503), the scheduler against a fake notifications API (SC-504), and warm-up exclusion
(SC-505). PGlite for the new cloud types. Simulator scenarios.

**Target Platform / Project Type**: unchanged.

**Performance Goals**: export of one year (about 6,000 sets) under 1 s.

**Constraints**: nothing is sent anywhere except through the share sheet the lifter opens;
permission denial never blocks logging.

## Constitution Check

| Principle | Pre | Post |
| --- | --- | --- |
| I. Design baseline | Pass: TR-04, TR-09–TR-13 cited; TR-05 and the Live Activity deviations are written down in the spec | Pass |
| II. Offline durability | Pass: every new write is one transaction plus an outbox row | Pass: R38 |
| III. Owner isolation | Pass: owner-scoped tables and cloud RLS unchanged | Pass: the cloud migration only adds type names |
| IV. Units and dates | Pass: goals compare unrounded kg; bodyweight keeps the original unit | Pass: R37, R39 |
| V. Fast, native, accessible | Pass: FR-513 | Pass: native share sheet and notifications |
| VI. Verified | Pass | Pass: the scheduler is tested with a fake API; notifications are checked on the simulator |
| VII. From scratch | Pass | Pass |

## Project Structure (additions)

```text
supabase/migrations/20261203000000_p5_types.sql
src/data/schema.ts                    # v6
src/domain/goals.ts  src/domain/csv.ts  src/domain/reminders.ts
src/data/goals.ts  src/data/bodyweight.ts  src/data/exportData.ts
src/notifications/scheduler.ts        # owns OS request ids (device_state)
src/app/(tabs)/settings/{goals,goal-edit,bodyweight,export,reminders}.tsx
tests/domain/{goals,csv,reminders}.test.ts
tests/repository/{goals,bodyweight,warmup,export}.test.ts
tests/notifications/scheduler.test.ts  tests/cloud/p5Types.test.ts
```

## Complexity Tracking

| Item | Why needed | Simpler alternative rejected because |
| --- | --- | --- |
| Rebuilding `set_row` to widen the phase check | SQLite cannot alter a CHECK constraint | Storing warm-ups in another table would split every set query in two |
