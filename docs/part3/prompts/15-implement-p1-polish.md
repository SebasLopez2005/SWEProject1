# Prompt 15 — implement P1 Polish (T073–T077)

- **Command:** `/speckit-implement` (SpecKit 1.4.5), Phase 8.
- **Agent:** Claude Code, Claude Opus 5.5. Requested by Sebastian Lopez.
- **Date:** 2026-12-01.

## Prompt

```text
/speckit-implement
Implement Phase 8 (Polish, T073–T078): the gated 30-workout dev seed, SC-003 and UI-04 measurements,
an accessibility audit, the app README, the full check run including Story 1 in a release build
without Metro, and the first-time-user timing.
```

## What was built

| Task | Result |
| --- | --- |
| T073 | `src/data/devSeed.ts`. It requires `allow: __DEV__`, refuses when a workout is unfinished, and adds 30 finished workouts on the 30 previous days. The Settings "Developer" section renders only when `__DEV__` is true. 3 tests. |
| T074 | `src/state/perf.ts`, dev only, logs tap-to-render time. With 35 workouts stored it measured 41–64 ms (target < 500 ms). UI-04 Train and SC-005 density were checked with screenshots. |
| T075 | Scripted audit: all interactive elements are labelled. Touch targets below 44 pt were fixed: number fields, segmented options, and the pending-set number button. |
| T076 | `apps/speckit/README.md`: setup, scripts, release run, dev seed gate, layout, and catalog licence and attribution (Free Exercise DB, Unlicense, pinned revision and SHA-256). |
| T077 | typecheck, lint and 104 tests pass. A Release build ran Story 1 with Metro stopped. |
| T078 | **Not done.** It needs a person new to the app. It is marked open in tasks.md and listed as a gap. |

Result: 104 tests pass. 77 of 78 P1 tasks are done.

## Decisions and gaps

| Item | Decision | Artifact |
| --- | --- | --- |
| How to time SC-003 on the simulator | A dev-only marker from the check-mark tap to the workout screen's next data render, logged to Metro. A release build has no timing code path. | `src/state/perf.ts` |
| Network-off proof | Release build, Metro stopped and no network code in `src/`. The host network stayed on, so a physical-device airplane-mode run is still owed. | evidence README |
| First-time-user timing (SC-004) | Left open rather than faked: it needs someone new to the app. | tasks.md T078 |
