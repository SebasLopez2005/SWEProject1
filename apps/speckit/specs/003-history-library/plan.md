# Implementation Plan: History, Corrections and Exercise Library

**Branch**: `speckit/20-spec-p3` | **Date**: 2026-12-01 | **Spec**: [spec.md](spec.md)

## Summary

Add two tabs (History and Library) and four routes to the existing app.

- **History:** keyset-paged history with filters, a workout detail, and correction of finished
  workouts that reuses the active-workout components.
- **Library:** custom exercises in the shared exercise table, plus a "How to perform" view with
  catalog photos at the pinned revision, numbered steps, and an anatomical male/female muscle
  figure.

Custom exercises sync as a new P2 record type. Details: [research.md](research.md) (R24–R30),
[data-model.md](data-model.md), [contracts/](contracts), [quickstart.md](quickstart.md).

## Technical Context

**Language/Version**: TypeScript (strict).

**Primary Dependencies**: everything from P1 and P2, plus `expo-image` 58,
`react-native-body-highlighter` 3.2 and `react-native-svg` 15.16 (installed with
`npx expo install`).

**Storage**: SQLite migration v4 (exercise columns, `settings.body_figure`). Cloud migration
`20261202000000_p3_exercise.sql`.

**Testing**: Vitest repository tests (history paging, corrections, custom exercises, exercise
history). PGlite tests for the new cloud record type. Simulator scenarios 1–8.

**Target Platform / Project Type**: unchanged (iOS 26; one Expo app plus SQL migrations).

**Performance Goals**: a history page in under 100 ms with 100 workouts (keyset on an existing
index). Opening "How to perform" never waits for the network.

**Constraints**:
- Photos are optional and never block.
- Everything except photos works offline (SC-305).
- Corrections keep P2's sync guarantees.

## Constitution Check

| Principle | Pre | Post |
| --- | --- | --- |
| I. Design baseline | Pass: FW-12–19, TR-06, TR-06A, TR-07A cited | Pass: R27 cites A-EX-2; R28 uses the pinned catalog revision |
| II. Offline durability | Pass: FR-307 | Pass: every correction is one transaction plus an outbox entry; `LAST_SET` rule |
| III. Owner isolation | Pass: custom exercises visible only to their creator | Pass: owner-scoped search and the cloud's per-owner rows |
| IV. Units and dates | Pass: detail in the preferred unit; date edits not in the future | Pass |
| V. Fast, native, accessible | Pass: FR-319 | Pass: keyset paging; text list beside the figure; Reduce Motion stops the photo animation |
| VI. Verified | Pass | Pass: repository and PGlite tests; simulator scenarios |
| VII. From scratch | Pass | Pass: new code; shared open-source dependency noted in R29 |

## Project Structure (additions)

```text
supabase/migrations/20261202000000_p3_exercise.sql
src/data/schema.ts                       # migration v4
src/data/history.ts                      # listHistory, exerciseHistory
src/data/exercises.ts                    # custom exercise rules, ExerciseView
src/domain/muscles.ts                    # catalog muscle → figure slug table
src/ui/BodyFigure.tsx  src/ui/FormPhotos.tsx
src/app/(tabs)/history/{_layout,index}.tsx
src/app/(tabs)/library/{_layout,index}.tsx
src/app/history/[id].tsx  src/app/history/edit/[id].tsx
src/app/exercise/[id].tsx src/app/exercise/edit.tsx
tests/repository/{history,corrections,customExercises}.test.ts
tests/domain/muscles.test.ts  tests/cloud/exerciseType.test.ts
```

## Complexity Tracking

None.
