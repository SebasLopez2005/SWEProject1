---

description: "Task list for P1 offline workout recording"
---

# Tasks: Offline Workout Recording

**Input**: Design documents from `/specs/001-offline-workout-recording/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Requested. Constitution v1.1.0 Principle VI requires automated tests for domain rules,
repository transactions and (from P2) sync, overriding the template's "tests optional" default.
UI tasks are verified with the simulator scenarios in `quickstart.md`.

**Organization**: Tasks are grouped by user story so each story can be implemented and tested on
its own. Constrained fields cite `data-model.md` as `Entity.field`; constraints are not repeated.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US5)
- Paths are relative to `apps/speckit`

## Path Conventions

Single Expo project per plan.md: `src/app` (routes), `src/domain`, `src/data`, `src/state`,
`src/ui`, `tests/`, `scripts/`, `assets/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [X] T001 Create the Expo SDK 58 app in `apps/speckit` with `create-expo-app` (TypeScript template), keeping `.specify/` and `specs/`; set name "Fitness & Workout Log", slug `fitness-workout-log-speckit`, iOS bundle ID `com.swiftlycr.fitnesslog.speckit`, dark `userInterfaceStyle` in app.json (research R1)
- [X] T002 Install `expo-router`, `expo-sqlite`, `expo-crypto`, `expo-glass-effect`, `expo-haptics` with `npx expo install`, and `vitest` as a dev dependency, in package.json (research R1, R2, R4, R11)
- [X] T003 [P] Configure strict TypeScript in tsconfig.json and ESLint (eslint-config-expo) in eslint.config.js; add `typecheck`, `lint`, `test` scripts to package.json (Constitution VI)
- [X] T004 [P] Configure Vitest for Node (no React Native) in vitest.config.ts, including `tests/**/*.test.ts` (research R3)
- [X] T005 [P] Write the catalog builder in scripts/build-catalog.mjs per research R6: download the pinned revision, fail if SHA-256 differs, map logging type with the rule and override list, write assets/catalog/exercises.json (fields from `data-model.md` exercise.id, exercise.source_id, exercise.logging_type, exercise.primary_muscles, exercise.secondary_muscles, exercise.instructions); add `catalog:build` script
- [X] T006 Run `npm run catalog:build`, commit assets/catalog/exercises.json and record the exercise count and logging-type counts in specs/001-offline-workout-recording/research.md R6 (research R6)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Storage, domain primitives, app shell and first-launch unit choice

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

### Tests for the foundation (write first, expect failures)

- [X] T007 [P] Write unit tests for dates (today, `YYYY-MM-DD`, future check, timezone-independent) in tests/domain/dates.test.ts (FR-011)
- [X] T008 [P] Write unit tests for units (tenths parse/format, kg↔lb with 2.20462, one-decimal display, summing unrounded values) in tests/domain/units.test.ts (FR-029)
- [X] T009 [P] Write unit tests for validation of every constrained field in tests/domain/validation.test.ts (FR-005, FR-019, FR-020, FR-026)
- [X] T010 Write repository foundation tests (migrations idempotent, catalog seed idempotent by stable ID, settings update writes exactly one outbox row, a thrown error inside a transaction leaves no rows) in tests/repository/foundation.test.ts (FR-013, FR-017)

### Implementation

- [X] T011 Define the `SqlDriver` port (`exec`, `all`, `get`, `run`, `transaction`) in src/data/driver.ts (research R3)
- [X] T012 [P] Implement the expo-sqlite adapter with WAL, foreign keys and `withExclusiveTransactionAsync` in src/data/expoDriver.ts (research R2)
- [X] T013 [P] Implement the node:sqlite adapter for tests in tests/nodeDriver.ts (research R3)
- [X] T014 Write migration v1 creating every table in `data-model.md` (profile, settings, exercise, workout, entry, set_row, routine, routine_item, device_state, outbox) with checks for `data-model.md` workout.state, set_row.state, set_row.phase, entry.unit, entry.rest_mode, entry.rest_s, workout.revision, profile.owner_kind, profile.schema_version and a partial unique index for one active workout per owner (FR-002) in src/data/schema.ts
- [X] T015 [P] Implement date helpers for `data-model.md` workout.workout_date in src/domain/dates.ts
- [X] T016 [P] Implement unit helpers for `data-model.md` set_row.actual_load_tenths, set_row.actual_unit and settings.unit in src/domain/units.ts (FR-029)
- [X] T017 [P] Implement validators for `data-model.md` set_row.actual_reps, set_row.actual_seconds, set_row.actual_rir, set_row.target_rir_min, set_row.target_rir_max, routine.name, routine_item.set_count, routine_item.rest_s and settings.default_rest_s in src/domain/validation.ts, returning field and allowed range
- [X] T018 Implement catalog seeding by stable UUID v5 from `data-model.md` exercise.source_id, updating `data-model.md` profile.catalog_version, in src/data/catalog.ts (FR-017)
- [X] T019 Implement `appendOperation` writing one row per mutation with `data-model.md` outbox.operation_id, outbox.local_seq, outbox.owner_id, outbox.base_revision, outbox.schema_version, outbox.timezone, outbox.aggregate_type, outbox.created_at and an outbox.payload valid against contracts/outbox-operation.schema.json in src/data/outbox.ts (FR-013)
- [X] T020 [P] Implement scoped change events (`activeWorkout`, `finishedWorkouts`, `routines`, `exercises`, `settings`, `rest`) in src/state/changes.ts (research R9)
- [X] T021 Implement the repository core: open and migrate, `RepositoryError` codes from contracts/repository.md, `getSettings` and `updateSettings` for `data-model.md` settings.unit, settings.show_equivalent, settings.text_scale, settings.default_rest_s, with `data-model.md` profile.owner_id = `device`, in src/data/repository.ts
- [X] T022 [P] Define theme tokens (graphite, charcoal, champagne) and the compact type scale multiplied by `data-model.md` settings.text_scale in src/ui/theme.ts (UI-01, research R10)
- [X] T023 [P] Build the UI kit (Text with scale, Button with Liquid Glass and solid fallback, NumberField, Card, ListRow, Segmented, ConfirmDialog; 44 pt targets and accessibility labels) in src/ui/kit.tsx (UI-02, FR-032)
- [X] T024 Implement the session provider (open database, seed catalog on first launch, expose repository, `useScoped(scopes, loader)` that reloads only while focused) in src/state/session.tsx (FR-033, research R9)
- [X] T025 Create the root stack and native tabs (Train, Routines, Settings) with large titles in src/app/_layout.tsx and src/app/(tabs)/_layout.tsx, plus a stack with a native large title per tab in src/app/(tabs)/{train,routines,settings}/_layout.tsx and placeholder screens src/app/(tabs)/{train,routines,settings}/index.tsx so every story builds on its own (path changed during implementation: native large titles need one stack per tab) (UI-04)
- [X] T026 Implement the first-launch unit choice and redirect when `data-model.md` settings.unit is null in src/app/onboarding/unit.tsx (FR-028)

**Checkpoint**: `npm test` passes T007–T010; the app launches offline to the unit choice, then to empty tabs

---

## Phase 3: User Story 1 - Log an ad hoc workout without a connection (Priority: P1) 🎯 MVP

**Goal**: start an empty workout, add catalog exercises, record typed sets inline with prefill and previous performance, edit/delete/undo, survive force-close, finish with a summary.

**Independent Test**: Story 1 independent test in spec.md (quickstart scenarios 2–4) in airplane mode with no account.

### Tests for User Story 1 (write first, expect failures)

- [X] T027 [P] [US1] Write tests for ad hoc prefill (previous set in entry, else latest completed working set, else empty; converted when units differ) in tests/domain/prefill.test.ts (FR-006)
- [X] T028 [P] [US1] Write tests for the summary (duration, completed counts, weighted volume in display unit, reps-only and timed totals separate) in tests/domain/summary.test.ts (FR-010)
- [X] T029 [P] [US1] Write repository tests for start/one active (`ACTIVE_EXISTS`), add entry, record by logging type with `VALIDATION`, edit, delete and renumber, undo delete, finish rules (`NOTHING_RECORDED`, empty entries dropped), discard with tombstone, one outbox row per mutation in tests/repository/workout.test.ts (FR-001, FR-002, FR-005, FR-008, FR-009, FR-013, FR-015)
- [X] T030 [P] [US1] Write a durability test: record 20 sets, close and reopen the database file, expect 20 done sets and the active workout; inject 3 storage failures and expect none recorded in tests/repository/durability.test.ts (SC-002, FR-012, FR-014)
- [X] T031 [P] [US1] Write tests for previous performance (latest finished workout only, reflects edits and deletions, "no previous record") and exercise search (case-insensitive substring, muscle filter, 10 recent first) in tests/repository/reads.test.ts (FR-007, FR-018)

### Implementation for User Story 1

- [X] T032 [P] [US1] Implement ad hoc prefill in src/domain/prefill.ts (FR-006)
- [X] T033 [P] [US1] Implement the summary calculator in src/domain/summary.ts (FR-010)
- [X] T034 [US1] Implement `startWorkout`, `addEntry` (updates `data-model.md` exercise.last_used_at), `recordSet`, `editSet`, `deleteSet`, `deleteEntry`, `undoDelete` (stores `data-model.md` device_state.undo_snapshot), renumbering `data-model.md` entry.position and set_row.position, setting set_row.completed_at and workout.last_set_at in src/data/repository.ts
- [X] T035 [US1] Implement `finishWorkout` (ad hoc rules, `data-model.md` workout.finished_at), `discardWorkout`, `getActiveWorkout`, `getWorkout`, `previousPerformance`, `suggestSet` and `searchExercises` in src/data/repository.ts (FR-009, FR-015)
- [X] T036 [US1] Implement "Finish now" for a reopened workout with `data-model.md` workout.finished_at set to workout.last_set_at, plus a repository test in tests/repository/workout.test.ts (FR-014, clarification 3)
- [X] T037 [P] [US1] Build the exercise picker (search field, muscle filter chips, recent section, results list) in src/app/exercise-picker.tsx (FR-018)
- [X] T038 [P] [US1] Build the inline set row (fields by `data-model.md` exercise.logging_type, prefilled values, single check-mark, inline validation message, done tint, row menu Edit/Delete) in src/ui/SetRow.tsx (FR-003, FR-004, FR-005, BL-06)
- [X] T039 [US1] Build the entry card (exercise name, "Last time" line, set rows, add set, delete entry with confirmation and Undo) in src/ui/EntryCard.tsx (FR-007, FR-008)
- [X] T040 [US1] Build the active workout screen (save-state label, entry cards, Add exercise, Finish, Discard with confirmation; subscribes to `activeWorkout` only and patches the changed row from the mutation result) in src/app/workout/index.tsx (FR-012, FR-016, FR-033)
- [X] T041 [US1] Replace the placeholder Train tab with the real one (Start empty workout; resume prompt with Resume / Finish now / Discard when a workout is active) in src/app/(tabs)/train/index.tsx (FR-001, FR-002, FR-014)
- [X] T042 [US1] Build the finish summary in src/app/workout/summary/[id].tsx (FR-010)
- [X] T043 [US1] Run quickstart scenarios 2–4 on the iPhone 17 Pro simulator in airplane mode; save screenshots in docs/part3/evidence/p1/ (SC-001)

**Checkpoint**: User Story 1 is the MVP and works on its own

---

## Phase 4: User Story 2 - Train from a planned routine (Priority: P2)

**Goal**: create, edit, reorder and delete routines with targets; start one; record against targets; skip, undo, extra sets; confirmed finish with planned vs completed counts.

**Independent Test**: Story 2 independent test in spec.md (quickstart scenario 5).

### Tests for User Story 2 (write first, expect failures)

- [X] T044 [P] [US2] Write tests for planned-row prefill (target first, load from the latest completed working set when the target has none) in tests/domain/prefill.test.ts (FR-006, clarification 1)
- [X] T045 [P] [US2] Write repository tests for routines (save, `DUPLICATE_NAME` ignoring case and spaces, reorder, delete), start from routine (pending rows with targets, snapshot unaffected by later edit or delete), skip/unskip, undo done, extra sets, planned finish (`NEEDS_CONFIRMATION` with pending count, pending → skipped, planned vs completed in summary) in tests/repository/routine.test.ts (FR-019, FR-021, FR-022, FR-023, FR-024)

### Implementation for User Story 2

- [X] T046 [P] [US2] Implement planned-row prefill in src/domain/prefill.ts (FR-006)
- [X] T047 [US2] Implement `saveRoutine`, `deleteRoutine`, `listRoutines`, `getRoutine` validating `data-model.md` routine.name, routine_item.set_count, routine_item.target_reps, routine_item.target_seconds, routine_item.target_load_tenths, routine_item.target_rir_min, routine_item.target_rir_max, routine_item.rest_mode in src/data/repository.ts
- [X] T048 [US2] Implement `startFromRoutine` (snapshot to entries and pending rows with `data-model.md` set_row.target_reps, set_row.target_seconds, set_row.target_load_tenths, set_row.target_unit, set_row.target_rir_min, set_row.target_rir_max, workout.routine_id, workout.routine_name, entry.planned), `skipSet`, `unskipSet`, `undoSet`, extra sets on planned workouts and planned finish rules in src/data/repository.ts (FR-021, FR-023, FR-024)
- [X] T049 [P] [US2] Replace the placeholder Routines tab with the routine list (list with exercise summary, New routine, delete with named confirmation) in src/app/(tabs)/routines/index.tsx (FR-019)
- [X] T050 [US2] Build the routine editor (name, add exercise via picker, reorder, set count, rep or time target by logging type, optional load and unit, RIR range, rest default/custom/off; inline errors) in src/app/routine/[id].tsx (FR-019, FR-020)
- [X] T051 [US2] Extend SetRow with the target caption, Skip/Unskip and Undo for done rows in src/ui/SetRow.tsx (FR-022)
- [X] T052 [US2] Add routine start buttons to the Train tab and the planned-finish confirmation ("N planned sets will be saved as skipped") to the workout screen in src/app/(tabs)/train/index.tsx and src/app/workout/index.tsx (FR-024)
- [X] T053 [US2] Run quickstart scenario 5 on the simulator; save screenshots in docs/part3/evidence/p1/

**Checkpoint**: User Stories 1 and 2 both work independently

---

## Phase 5: User Story 3 - Rest between sets (Priority: P3)

**Goal**: one in-app rest countdown that starts after a working set, survives restarts and supports pause, resume, +30 s and skip.

**Independent Test**: Story 3 independent test in spec.md (quickstart scenario 6).

### Tests for User Story 3 (write first, expect failures)

- [X] T054 [P] [US3] Write tests for the rest state machine (start from deadline, pause stores remaining, resume, +30 s, skip, never negative after the deadline) in tests/domain/rest.test.ts (FR-027)
- [X] T055 [P] [US3] Write repository tests: rest starts only when another working set remains, uses entry rest or `data-model.md` settings.default_rest_s, respects `off`, replaces the previous countdown, clears on undo of its set, finish and discard in tests/repository/rest.test.ts (FR-026, FR-027)

### Implementation for User Story 3

- [X] T056 [P] [US3] Implement the rest state machine in src/domain/rest.ts (FR-027)
- [X] T057 [US3] Update `recordSet`, `undoSet`, `finishWorkout`, `discardWorkout` to set or clear `data-model.md` device_state.rest_set_id, device_state.rest_deadline_at and device_state.rest_remaining_ms in the same transaction, and add `restControl` and `getRestState` in src/data/repository.ts
- [X] T058 [P] [US3] Implement a one-second rest clock that derives remaining time from the stored deadline in src/state/restClock.ts (FR-027)
- [X] T059 [US3] Build the rest bar (remaining time, Pause/Resume, +30 s, Skip; accessible live label) and place it on the workout screen in src/ui/RestBar.tsx and src/app/workout/index.tsx (FR-027)
- [X] T060 [US3] Run quickstart scenario 6 on the simulator; save screenshots in docs/part3/evidence/p1/

**Checkpoint**: rest works without changing Stories 1–2 behaviour

---

## Phase 6: User Story 4 - Reuse a session and catch up on a missed one (Priority: P4)

**Goal**: save a finished workout as a routine; log a workout on an earlier date.

**Independent Test**: Story 4 independent test in spec.md (quickstart scenario 7).

### Tests for User Story 4 (write first, expect failures)

- [X] T061 [P] [US4] Write repository tests for `saveWorkoutAsRoutine` (order, set counts, targets with and without results as loads, name rules) and for an earlier-date workout (future date rejected, `data-model.md` workout.started_at null, duration "Not recorded") in tests/repository/reuse.test.ts (FR-011, FR-025)

### Implementation for User Story 4

- [X] T062 [US4] Implement `saveWorkoutAsRoutine` and `startWorkout({ date })` for `data-model.md` workout.workout_date in src/data/repository.ts
- [X] T063 [P] [US4] Add "Save as routine" (name field, review list, "use results as targets" switch) to src/app/workout/summary/[id].tsx (FR-025)
- [X] T064 [P] [US4] Add "Log an earlier workout" with a date picker that disables future dates to src/app/(tabs)/train/index.tsx (FR-011)
- [X] T065 [US4] Run quickstart scenario 7 on the simulator; save screenshots in docs/part3/evidence/p1/

---

## Phase 7: User Story 5 - Units and readable text (Priority: P5)

**Goal**: settings for unit, equivalent display, text size and default rest; per-row unit switch with Convert or Keep; usable at 200 %.

**Independent Test**: Story 5 independent test in spec.md (quickstart scenarios 8–9).

### Tests for User Story 5 (write first, expect failures)

- [X] T066 [P] [US5] Write tests for weight formatting with and without the equivalent ("60 kg (132.3 lb)") and for Convert vs Keep on a row in tests/domain/format.test.ts (FR-030, FR-031)
- [X] T067 [P] [US5] Write a repository test that switching `data-model.md` settings.unit five times leaves every stored `data-model.md` set_row.actual_load_tenths and set_row.actual_unit unchanged in tests/repository/units.test.ts (SC-007)

### Implementation for User Story 5

- [X] T068 [P] [US5] Implement weight formatting in src/domain/format.ts and use it in SetRow, EntryCard and the summary (FR-030)
- [X] T069 [US5] Replace the placeholder Settings tab with the settings screen (unit, show equivalent, text size 100–200 %, default rest) in src/app/(tabs)/settings/index.tsx (FR-026, FR-028, FR-030, FR-032)
- [X] T070 [US5] Add the per-row unit switch with a Convert / Keep prompt that writes `data-model.md` entry.unit in src/ui/SetRow.tsx and `setEntryUnit` in src/data/repository.ts (FR-031)
- [X] T071 [US5] Make set rows wrap to two lines above 150 % text and check every P1 screen for clipped content in src/ui/SetRow.tsx and src/ui/kit.tsx (FR-032)
- [X] T072 [US5] Run quickstart scenarios 8–9 on the simulator; save screenshots in docs/part3/evidence/p1/ (SC-006, SC-007)

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: performance, density, accessibility and evidence across all stories

- [X] T073 [P] Add a development-only generator of 30 finished workouts, gated behind `__DEV__` and a Settings "Developer" section hidden in release builds, in src/data/devSeed.ts (needed for SC-003; Constitution "explicitly gated" shortcuts)
- [X] T074 Measure SC-003 (one tap, under 0.5 s with 30 workouts) and SC-005 / quickstart scenario 10 (UI-04 density) on the simulator; record results in docs/part3/evidence/p1/README.md
- [X] T075 [P] Audit accessibility labels, 44 pt targets and VoiceOver order on all P1 screens; fix in src/ui/ and src/app/ (FR-032)
- [X] T076 [P] Write apps/speckit/README.md (setup, scripts, catalog licence and attribution, how to run quickstart) (Constitution I catalog attribution)
- [X] T077 Run `npm run typecheck`, `npm run lint`, `npm test` and the full quickstart, including Story 1 in a release build with the network off (a development build cannot run offline because it loads JavaScript from Metro); list anything not verified in docs/part3/evidence/p1/README.md (Constitution VI)
- [ ] T078 (open: needs a tester who is new to the app; the developer and the agent cannot stand in) Time one person new to the app (not the developer) starting an ad hoc workout, adding an exercise, recording three sets and finishing without help; record the time and any confusion in docs/part3/evidence/p1/README.md (SC-004)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies.
- **Foundational (Phase 2)**: depends on Setup; blocks all stories.
- **User Stories (Phases 3–7)**: depend on Foundational. Constitution VII: implement in priority
  order and do not start a story while an earlier one fails its checkpoint.
- **Polish (Phase 8)**: after the stories that will ship.

### User Story Dependencies

- **US1 (P1)**: after Foundational. No dependency on other stories.
- **US2 (P2)**: after Foundational; reuses SetRow and the workout screen from US1 (T038, T040).
- **US3 (P3)**: after US1 (rest hooks into `recordSet`); works with or without US2.
- **US4 (P4)**: after US1 (summary screen); routine saving reuses US2's routine storage (T047).
- **US5 (P5)**: after US1; settings screen is independent of US2–US4.

### Within Each User Story

- Tests first and failing, then domain, then repository, then UI, then the simulator check.

### Parallel Opportunities

- T003–T005 in Setup; T007–T009, T012–T013, T015–T017, T020, T022–T023 in Foundational.
- Within a story, all test tasks marked [P], then domain tasks marked [P], and UI pieces in
  separate files (for example T037 and T038).
- With two people (Sebastian and Diego): after US1's repository tasks (T034–T036), one builds the
  US1 screens while the other starts US2's routine tests and repository work.

---

## Parallel Example: User Story 1

```bash
# Tests for User Story 1 together:
Task: "Ad hoc prefill tests in tests/domain/prefill.test.ts"
Task: "Summary tests in tests/domain/summary.test.ts"
Task: "Workout repository tests in tests/repository/workout.test.ts"
Task: "Durability test in tests/repository/durability.test.ts"
Task: "Reads tests in tests/repository/reads.test.ts"

# Domain pieces together:
Task: "Prefill in src/domain/prefill.ts"
Task: "Summary in src/domain/summary.ts"

# Independent screens together:
Task: "Exercise picker in src/app/exercise-picker.tsx"
Task: "Set row in src/ui/SetRow.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 Setup, then Phase 2 Foundational.
2. Phase 3 User Story 1.
3. **Stop and validate** with quickstart scenarios 2–4 in airplane mode. This is the first demo.

### Incremental Delivery

1. US1 → validate → demo (MVP).
2. US2 → validate → demo planned training.
3. US3 → US4 → US5, each validated before the next (Constitution VII).
4. Polish: performance, density, accessibility, evidence.

### If time runs out

Stories not completed by the deadline are reported as gaps in docs/part3/REPORT.md rather than
shipped half-working (Constitution VII).

---

## Notes

- [P] tasks touch different files and have no unfinished dependencies.
- Commit after each task or logical group; open a PR per phase.
- If code must diverge from a task, update this file in the same PR (Constitution workflow).
