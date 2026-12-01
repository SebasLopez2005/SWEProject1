---
description: "Task list for P5 goals, export, bodyweight, reminders and warm-ups"
---

# Tasks: Goals, Export, Bodyweight, Reminders and Warm-ups

**Input**: `specs/005-goals-export/`. Tests come first in each story. Paths are relative to
`apps/speckit`. IDs continue at T401.

## Phase 1: Foundation

- [ ] T401 `npx expo install expo-notifications expo-file-system` and rebuild the development client (plan, R40, R41)
- [ ] T402 SQLite v6: `goal`, `bodyweight`, settings columns, `device_state.notification_ids`, `set_row` rebuild with `warmup` (data-model.md, R43)
- [ ] T403 [P] Cloud migration `20261203000000_p5_types.sql` with `tests/cloud/p5Types.test.ts` (FR-505, R38)
- [ ] T404 [P] Phone sync for `goal` and `bodyweight`: types, outbox schema, `apply.ts`, scopes, push order, settings payload fields (FR-505)
- [ ] T405 Profile: Goals, Bodyweight, Export and Reminders rows; register routes (contracts/screens-p5.md)

## Phase 2: User Story 1 — Lift goals (P1)

- [ ] T406 [P] [US1] `tests/domain/goals.test.ts`: TR-09 example, ties, deadline passed, warm-ups ignored (SC-501)
- [ ] T407 [US1] `src/domain/goals.ts` and repository goal CRUD and `goalProgress` with tests (FR-501, FR-502)
- [ ] T408 [US1] Goals list and goal editor screens (FR-501, FR-502)

## Phase 3: User Story 2 — Bodyweight (P2)

- [ ] T409 [P] [US2] `tests/repository/bodyweight.test.ts`: add, edit, delete, future refused, units kept (SC-502)
- [ ] T410 [US2] Repository bodyweight methods and target in settings (FR-503, FR-504)
- [ ] T411 [US2] Bodyweight screen with chart, table, list and target (FR-503, FR-504)

## Phase 4: User Story 3 — Export (P3)

- [ ] T412 [P] [US3] `tests/domain/csv.test.ts` and `tests/repository/export.test.ts`: quoting, BOM, one row per set, units and targets separate, parsed back (SC-503)
- [ ] T413 [US3] `src/domain/csv.ts`, `src/data/exportData.ts` (FR-506, FR-507)
- [ ] T414 [US3] Export screen: write files and share each through the share sheet (FR-506, FR-508)

## Phase 5: User Story 4 — Reminders and rest alert (P4)

- [ ] T415 [P] [US4] `tests/notifications/scheduler.test.ts` with a fake API: replace not duplicate, cancel today on finish, rest replace and cancel (SC-504)
- [ ] T416 [US4] `src/domain/reminders.ts` messages, `src/notifications/scheduler.ts`, root-layout listener that opens Train (FR-509, FR-510)
- [ ] T417 [US4] Reminders screen with permission state and rest-alert switch (FR-509–FR-511)

## Phase 6: User Story 5 — Warm-up sets (P5)

- [ ] T418 [P] [US5] `tests/repository/warmup.test.ts`: no rest, excluded from summary, history counts, "Last time", P4 and goals; `LAST_SET` counts working sets only (SC-505)
- [ ] T419 [US5] `addWarmupSet`, phase-aware queries and summary (FR-512)
- [ ] T420 [US5] Entry menu "Add warm-up set"; W label on warm-up rows (FR-512)

## Phase 7: Polish

- [ ] T421 Typecheck, lint, tests; simulator quickstart 1–8; evidence in `docs/part3/evidence/p5/` (FR-513)

## Dependencies

T401–T405 come first. US1–US4 are independent. US5 touches shared queries, so it goes last.
T421 is final.

## Analyze (2026-12-01)

Coverage: FR-501 T407–T408; FR-502 T406–T408; FR-503–FR-504 T409–T411; FR-505 T403–T404;
FR-506–FR-508 T412–T414; FR-509–FR-511 T415–T417; FR-512 T418–T420; FR-513 T421. SC-501–SC-505
each have a test task. Constitution: the deviations (TR-05, Live Activity) are written in the
spec (Principle I); the `set_row` rebuild is in Complexity Tracking.

| ID | Severity | Finding | Resolution |
| --- | --- | --- | --- |
| B1 | Medium | The spec says goals use "done working sets" but the `LAST_SET` rule in P3 counted any done set | T418–T419 make `LAST_SET` count working sets |
| B2 | Low | The spec counts reminder weekdays from Monday; Expo counts from Sunday = 1 | The data model stores Expo weekdays; the UI shows names |
