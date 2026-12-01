# Prompt 11 — implement P1 User Story 2 (T044–T053)

- **Command:** `/speckit-implement` (SpecKit 1.4.5), Phase 4 only.
- **Agent:** Claude Code, Claude Opus 5.5. Requested by Sebastian Lopez.
- **Date:** 2026-12-01.

## Prompt

```text
/speckit-implement
Implement Phase 4 (User Story 2, T044–T053): tests first, then planned prefill, routine
repository and planned workouts, the Routines tab and editor, targets/skip/undo on set rows,
routine start on Train, then quickstart scenario 5 on the simulator.
```

## What was built

| Tasks | Result |
| --- | --- |
| T044–T045 | 13 new tests, all failing first. |
| T046 | `prefillPlanned`: target, then the latest completed load when the target has none, converted to the entry unit. |
| T047–T048 | `saveRoutine` (create/replace, ordered items, validation per logging type, duplicate names ignoring case and spaces), `deleteRoutine` with tombstone, `startFromRoutine` (snapshot to pending rows with targets and rest rules), `skipSet`, `unskipSet`, `undoSet`. Routine outbox payloads validate against the schema. |
| T049–T050 | Routines tab with empty state; routine editor with picker hand-off, reorder, set count, rep/time target, optional load and unit, RIR range, rest default/custom/off, delete. |
| T051–T052 | Set row target caption, skip/restore, "Mark as not done"; Train lists routines to start. |
| T053 | Scenario 5 verified with 7 screenshots. |

Result: 71 tests pass; 53 of 78 P1 tasks done.

## Changes to the artifacts during implementation

| Change | Why | Artifact |
| --- | --- | --- |
| Undoing a done row keeps its last values as the row's draft. | Spec Story 2 scenario 6 says values stay editable; the data model said pending rows hold no actuals. Only done rows count toward totals and prefill, so nothing else changes. | data-model.md set_row note |
| Recorded planned rows keep showing their target. | Found in the simulator: the target disappeared once a row was done, so "the target still reads 12" was not visible. | — (UI fix) |
| The exercise picker returns a choice to the routine editor through a one-shot handler (`src/state/picker.ts`). | The picker was built for workouts only in US1. | — |
| Skip/undo failures now show an alert. | The first version swallowed errors, which would hide a failed save (Constitution II). | — |
