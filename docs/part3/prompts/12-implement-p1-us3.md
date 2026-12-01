# Prompt 12 — implement P1 User Story 3 (T054–T060)

- **Command:** `/speckit-implement` (SpecKit 1.4.5), Phase 5 only.
- **Agent:** Claude Code, Claude Opus 5.5. Requested by Sebastian Lopez.
- **Date:** 2026-12-01.

## Prompt

```text
/speckit-implement
Implement Phase 5 (User Story 3, T054–T060): tests first, then the rest state machine,
repository rest hooks and controls, the rest clock and rest bar, then quickstart scenario 6.
```

## What was built

| Tasks | Result |
| --- | --- |
| T054–T055 | 14 new tests, failing first. |
| T056 | `src/domain/rest.ts`: start from an absolute deadline, pause stores the remaining time, resume, +30 s (counts from now once the deadline passed), never negative. |
| T057 | Recording a set starts or replaces the single countdown in the same transaction; undo or delete of its set, finish and discard clear it; `restControl` and `getRestState` touch device state only. |
| T058–T059 | `useRestClock` (ticks from the stored deadline; first tick immediate) and `RestBar` (Pause/Resume, +30 s, Skip; live accessibility label; haptic at zero). |
| T060 | Scenario 6 verified with 7 screenshots. |

Result: 85 tests pass; 60 of 78 P1 tasks done.

## Decisions and corrections during implementation

| Item | Decision | Artifact |
| --- | --- | --- |
| What "another working set remains" means for ad hoc workouts | The next set is unknown, so rest starts after every ad hoc set; planned workouts need a pending row. | research.md R8 |
| Deleting the set that started the countdown | Clears it, like undo. `deleteSet` now also announces the `rest` change so the bar does not go stale. | — |
| Lint `react-hooks/purity` rejected reading the clock during render | The clock is read only in timer callbacks, with an immediate first tick so a new countdown never shows stale time. | — |
