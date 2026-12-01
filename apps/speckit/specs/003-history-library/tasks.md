---

description: "Task list for P3 history, corrections and exercise library"
---

# Tasks: History, Corrections and Exercise Library

**Tests**: requested (Constitution VI). Tests come first in each story and fail before the
implementation. All paths are relative to `apps/speckit`. IDs continue at T201.

## Phase 1: Setup

- [ ] T201 Install `expo-image`, `react-native-body-highlighter` and `react-native-svg` with `npx expo install` (plan.md, research R28, R29)

## Phase 2: Foundational

- [ ] T202 SQLite migration v4: exercise columns, `settings.body_figure`, name_key backfill, partial unique index (data-model.md)
- [ ] T203 [P] Cloud migration `20261202000000_p3_exercise.sql` adding the `exercise` type, with `tests/cloud/exerciseType.test.ts` (FR-313)
- [ ] T204 [P] Phone sync support for `exercise`: types, `apply.ts`, scopes, payload, and `FakeGateway` accepting the type (FR-313)
- [ ] T205 Add History and Library tabs with their stacks; register the new routes in the root stack (research R24)

## Phase 3: US1 — See and open finished workouts (P1) 🎯

- [ ] T206 [P] [US1] `tests/repository/history.test.ts`: paging with equal dates returns each workout once and in order; row names and "and N more"; set count (FR-301, SC-301)
- [ ] T207 [US1] `src/data/history.ts` `listHistory` and repository wiring (FR-301)
- [ ] T208 [US1] History tab list with pages and an empty state (FR-301)
- [ ] T209 [US1] `/history/[id]` detail showing sets in the preferred unit, duration and volume (FR-302)

## Phase 4: US2 — Narrow history (P2)

- [ ] T210 [P] [US2] Filter tests: date range, exercise, combined, none (FR-303)
- [ ] T211 [US2] Filters in `listHistory` and the filter bar UI with clear and a no-match message (FR-303)

## Phase 5: US3 — Correct or delete (P3)

- [ ] T212 [P] [US3] `tests/repository/corrections.test.ts`: edit a set on a finished workout (validation, no rest started); add a set and an entry; the last done set or entry is refused with `LAST_SET`; date change rejects the future; delete removes it from history and previous performance; each queues a snapshot or tombstone (FR-304–FR-307, SC-302, SC-303)
- [ ] T213 [US3] Repository editing mode for finished workouts, plus `changeWorkoutDate` and `deleteFinishedWorkout` (FR-304–FR-307)
- [ ] T214 [US3] `/history/edit/[id]` reusing EntryCard and SetRow, with a date stepper and delete-with-confirmation naming the date and set count (FR-304–FR-306)

## Phase 6: US4 — Follow one exercise (P4)

- [ ] T215 [P] [US4] Exercise history test: newest first, done sets only, includes archived exercises (FR-308)
- [ ] T216 [US4] `exerciseHistory` and its section on `/exercise/[id]`; link from a workout entry's menu (FR-308)

## Phase 7: US5 — My own exercises (P5)

- [ ] T217 [P] [US5] `tests/repository/customExercises.test.ts`: create; duplicates against catalog and own names, ignoring case and spaces; type locked after use; rename shows everywhere; archive hides from search but keeps history; delete only when unused; queues `exercise` snapshots (FR-309–FR-313, SC-304)
- [ ] T218 [US5] `src/data/exercises.ts` and the repository methods; `ever_used` set on set completion (FR-309–FR-312)
- [ ] T219 [US5] Library tab: search with muscle and equipment filters, a custom badge, "New exercise" (FR-314)
- [ ] T220 [US5] `/exercise/edit` form with name, type (locked after use) and muscles; rename and archive on `/exercise/[id]` (FR-309–FR-312)

## Phase 8: US6 — How to perform (P6)

- [ ] T221 [P] [US6] `tests/domain/muscles.test.ts`: every catalog muscle maps to a figure slug or the text list; primary intensity 2, secondary 1 (research R29)
- [ ] T222 [US6] `src/domain/muscles.ts`, `src/ui/BodyFigure.tsx` (front and back, male/female, text list) and the `settings.bodyFigure` toggle (FR-315, FR-317)
- [ ] T223 [US6] `src/ui/FormPhotos.tsx`: pinned-revision URLs, 1.5 s alternation, Reduce Motion, offline message (FR-315, FR-316)
- [ ] T224 [US6] "How to perform" on `/exercise/[id]`: numbered steps, photos and figure; entry points from the picker and the workout entry menu; steps and figure work with no connection (FR-315, FR-318, SC-305)

## Phase 9: Polish

- [ ] T225 Run typecheck, lint and tests; rebuild; run quickstart scenarios 1–8 including 200 %; save `docs/part3/evidence/p3/` and list anything unverified (Constitution VI, FR-319, SC-306)
