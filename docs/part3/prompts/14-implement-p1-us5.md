# Prompt 14 — implement P1 User Story 5 (T066–T072)

- **Command:** `/speckit-implement` (SpecKit 1.4.5), Phase 7 only.
- **Agent:** Claude Code, Claude Opus 5.5. Requested by Sebastian Lopez.
- **Date:** 2026-12-01.

## Prompt

```text
/speckit-implement
Implement Phase 7 (User Story 5, T066–T072): tests first, then weight formatting, the settings
screen, the per-row unit switch with Convert / Keep, the 200 % text pass, then quickstart
scenarios 8–9.
```

## What was built

| Tasks | Result |
| --- | --- |
| T066–T067 | 9 new tests, failing first: `tests/domain/format.test.ts`, `tests/repository/units.test.ts` (five unit switches leave stored loads unchanged). |
| T068 | `src/domain/format.ts`: `formatLoad` shows the preferred unit first ("132.3 lb (60 kg)") and the equivalent only when on; used in set rows and "Last time". |
| T069 | Settings tab: preferred unit, show equivalent, default rest stepper (15–600 s, 15 s steps), text size stepper (100–200 %). |
| T070 | `setEntryUnit` in the repository; the unit label on an unrecorded row is a button that asks Convert or Keep when a number is typed. |
| T071 | 200 % pass on every P1 screen (see below). |
| T072 | Scenarios 8–9 verified with 12 screenshots and a read of the stored values. |

Result: 101 tests pass; 72 of 78 P1 tasks done.

## Decisions and corrections during implementation

| Item | Decision | Artifact |
| --- | --- | --- |
| Which unit a recorded set is shown in | The preferred unit first, the entered unit in brackets when "show equivalent" is on, so switching to lb shows "132.3 lb (60 kg)" as the spec's independent test expects. | spec.md US5 |
| A refreshed suggestion overwrote "Keep" after a unit switch | After a switch the row keeps the lifter's choice and ignores the next suggestion until it is recorded. | — |
| Five-way text-size picker wrapped at 200 % | Replaced with an A− / A+ stepper. | contracts/screens.md (settings row unchanged) |
| Clipping found at 200 % | Rest bar controls move under the time; Train's paired buttons stack; list-row subtitles are no longer cut to two lines; routine-editor controls move under the name; segmented controls stack; workout header wraps. | FR-032 |
