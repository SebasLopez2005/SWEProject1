# Prompt 23 — implement P4 progress, muscle map and monthly report (T301–T316)

- **Command:** `/speckit-implement` on `specs/004-progress`.
- **Agent:** Claude Code, Claude Opus 5.5, running without supervision overnight.
- **Date:** 2026-12-01.

## Prompt

```text
/speckit-implement
Implement specs/004-progress tasks T301–T316. Write the calculation tests first with
hand-computed values (SC-401–SC-403), then the query, then the three screens in the Profile tab.
No new tables and no cloud changes. Every chart needs a text summary and a table. Verify on the
simulator with the sample data, including 200 %, and save evidence under docs/part3/evidence/p4.
```

## What was built

| Tasks | Result |
| --- | --- |
| T301 | `loadProgressWorkouts` (one query, done working sets only) and `earliestFinishedDate`. |
| T302, T305–T306, T308, T310–T311, T313 | `src/domain/progress.ts`: periods, Monday weeks, series, weekly buckets, comparison sentence, region scores and bands, month report with equal-day comparison and milestones. 13 tests. |
| T303 | `LineChart`, `BarChart`, `DataTable` on `react-native-svg`, with 44 pt touch targets and text selection. |
| T304 | Settings tab renamed Profile, with a Progress section. |
| T307, T309 | Progress screen (exercise chooser, periods, line chart, Open workout; weekly bars listing a week's workouts). |
| T312 | Muscle map (7 days, 30 days, custom range; band legend; sorted region list; contributions; unmapped count). |
| T314 | Monthly report with a month stepper, change lines and new bests. |
| T315 | Screens reload on `finishedWorkouts` and `exercises`; repository test for SC-404. |
| T316 | Simulator run, 9 screenshots. |

Result: 186 tests pass and 16 of 16 tasks are done.

## Decisions during implementation

| Item | Decision |
| --- | --- |
| A finished month that is longer than the previous one, such as March after February | The headline shows the whole month. The comparison lines use equal days (March 1–28 against February 1–28) and say so. `MonthReport` gained `compareCurrent` and `comparePrevious`. |
| Default exercise on the Progress screen | The first weighted exercise of the most recent workout in the period. |
