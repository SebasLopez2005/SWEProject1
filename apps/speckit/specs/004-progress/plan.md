# Implementation Plan: Progress, Muscle Map and Monthly Report

**Branch**: `speckit/22-spec-p4` | **Date**: 2026-12-01 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/004-progress/spec.md`

## Summary

P4 is read-only: no new tables, no new sync record types, no cloud migration. One query loads the
finished workouts in a date range with their done sets and the exercises' muscles. Pure functions
in `src/domain/progress.ts` turn that into series, weekly buckets, region scores and month
reports. Three screens in the Profile tab (the Settings tab renamed) draw them with small SVG
charts, and each chart has a text summary and a data table. Details: [research.md](research.md)
(R31–R36), [data-model.md](data-model.md), [contracts/](contracts), [quickstart.md](quickstart.md).

## Technical Context

**Language/Version**: TypeScript (strict).

**Primary Dependencies**: unchanged from P3. Charts use the installed `react-native-svg`; the
muscle map reuses `react-native-body-highlighter`. No chart library is added (R32).

**Storage**: no schema change. One read query, `loadProgressWorkouts(from, to)`.

**Testing**: Vitest domain tests with hand-computed fixtures (SC-401–403), a repository test for
the query and for refresh after a correction (SC-404), and simulator scenarios.

**Target Platform / Project Type**: unchanged.

**Performance Goals**: each P4 screen computes in under 100 ms with one year of data (about 300
workouts, 6,000 sets); the query uses the existing `workout_history` index.

**Constraints**: works fully offline; dates are strings, so timezones never move a workout to
another week or month (Constitution IV).

**Scale/Scope**: three screens, about 10 new files.

## Constitution Check

| Principle | Pre | Post |
| --- | --- | --- |
| I. Design baseline | Pass: FW-20–24, TR-07, TR-07A, TR-08 cited | Pass: R33 is the design's scoring proposal unchanged |
| II. Offline durability | Pass: read-only | Pass: no writes, no outbox changes |
| III. Owner isolation | Pass: owner-scoped query | Pass |
| IV. Units and dates | Pass: FR-401 converts from unrounded values | Pass: R31 sums in exact display units and rounds only for display; R34 uses calendar-date strings |
| V. Fast, native, accessible | Pass: FR-405, FR-412 | Pass: text summary and table per chart; 44 pt targets |
| VI. Verified | Pass | Pass: hand-computed fixtures; simulator scenarios |
| VII. From scratch | Pass | Pass: own chart components |

No violations.

## Project Structure (additions)

```text
src/domain/progress.ts                    # series, weeks, region scores, month report (pure)
src/data/progress.ts                      # loadProgressWorkouts (one query)
src/ui/charts/{LineChart,BarChart,DataTable}.tsx
src/ui/PeriodChips.tsx
src/app/(tabs)/settings/{progress,muscles,report}.tsx
src/app/(tabs)/settings/index.tsx         # Profile: progress entries above settings
tests/domain/progress.test.ts
tests/repository/progressQuery.test.ts
```

**Structure Decision**: P4 screens live in the existing Settings stack, which is renamed Profile
(FR-410), so the tab count stays at five.

## Complexity Tracking

None.
