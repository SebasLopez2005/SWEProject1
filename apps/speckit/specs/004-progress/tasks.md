---
description: "Task list for P4 progress, muscle map and monthly report"
---

# Tasks: Progress, Muscle Map and Monthly Report

**Input**: `specs/004-progress/` (plan, research R31–R36, data-model, contracts, quickstart).
Tests come first in each story, as the constitution requires. Paths are relative to
`apps/speckit`. IDs continue at T301.

## Phase 1: Foundation

- [ ] T301 `src/data/progress.ts` `loadProgressWorkouts(from, to)` and repository wiring; `tests/repository/progressQuery.test.ts` (done working sets only, archived and custom exercises included, owner-scoped) (data-model.md)
- [ ] T302 [P] `src/domain/progress.ts` skeleton: types, `periodRange`, `weekStart`, `entryValue` with tests for periods and Monday weeks (R31, R34)
- [ ] T303 [P] `src/ui/charts/{LineChart,BarChart,DataTable}.tsx` and `src/ui/PeriodChips.tsx` with 44 pt targets and text selection (R32)
- [ ] T304 Profile tab: rename the Settings tab and header, add the "Progress" section with three rows, register the three routes (FR-410, R35)

## Phase 2: User Story 1 — One exercise over time (P1)

- [ ] T305 [P] [US1] Tests: `exerciseSeries` for weighted (kg and lb mixed, display lb), reps-only and timed exercises; one point per workout; period filtering (SC-401)
- [ ] T306 [US1] `exerciseSeries` and the summary sentence (fewer than two points explains why) (FR-401, FR-405)
- [ ] T307 [US1] `/settings/progress` exercise section: choose exercise, period chips, line chart, selection with "Open workout", "Show numbers" (FR-401, FR-402, FR-404)

## Phase 3: User Story 2 — Weekly volume (P2)

- [ ] T308 [P] [US2] Tests: `weeklyVolume` zero-fill, partial week, and `compareLastTwo` with a zero previous week (SC-401)
- [ ] T309 [US2] `weeklyVolume`, `compareLastTwo`; the weekly section with bars, selection listing the week's workouts, and a table (FR-403, FR-404)

## Phase 4: User Story 3 — Muscle map (P3)

- [ ] T310 [P] [US3] Tests: four bench sets score chest 4.0 and shoulders and triceps 2.0; primary wins over secondary; unmapped sets; bands (SC-402)
- [ ] T311 [US3] `muscleScores` and `band` (FR-406)
- [ ] T312 [US3] `/settings/muscles`: 7 days, 30 days, custom range; shaded figure from settings; legend; sorted region list with exact totals; tap a region for contributions; note on estimation (FR-406–FR-408)

## Phase 5: User Story 4 — Monthly report (P4)

- [ ] T313 [P] [US4] Tests: in-progress month on Dec 10 compares Dec 1–10 with Nov 1–10; finished months compare whole months capped at the shorter; milestones (SC-403)
- [ ] T314 [US4] `monthReport` and `/settings/report` with a month stepper, change lines, milestones and an empty state (FR-409)

## Phase 6: Polish

- [ ] T315 Refresh on `finishedWorkouts` and `exercises` for all three screens, with a repository test that a deleted set lowers the series and the region score (FR-411, SC-404)
- [ ] T316 Typecheck, lint, tests; simulator quickstart scenarios 1–9 including 200 %; evidence in `docs/part3/evidence/p4/` (SC-405)

## Dependencies

- T301–T304 come before every story. US1–US4 are independent of each other after the
  foundation. T315 needs all screens; T316 is last.
- Parallel: T302 and T303; each story's test task with the previous story's screen.

## Analyze (2026-12-01)

`/speckit-analyze` coverage: FR-401–FR-412 and SC-401–SC-405 each map to at least one task
(FR-401 T305–T307; FR-402 T302, T307; FR-403 T308–T309; FR-404 T307, T309; FR-405 T303, T306;
FR-406 T310–T312; FR-407–FR-408 T312; FR-409 T313–T314; FR-410 T304; FR-411 T315; FR-412 T316).
Constitution gates: no violations.

| ID | Severity | Finding | Resolution |
| --- | --- | --- | --- |
| A1 | Low | The spec's Month report and Region score entities used different field names from data-model.md | Spec aligned |
| A2 | Medium | The spec's warm-up assumption had no mechanism | data-model query filters `phase = 'working'` |
