# Prompt 25 — implement P5 goals, export, bodyweight, reminders and warm-ups (T401–T421)

- **Command:** `/speckit-implement` on `specs/005-goals-export`.
- **Agent:** Claude Code, Claude Opus 5.5, running without supervision overnight.
- **Date:** 2026-12-01.

## Prompt

```text
/speckit-implement
Implement specs/005-goals-export tasks T401–T421. Install expo-notifications and
expo-file-system and rebuild once. SQLite v6 and the two-row cloud migration first; then goals,
bodyweight, export, reminders and the rest alert, and warm-up sets, each with failing tests
first. The scheduler must own every OS request id so changes replace and never duplicate. Verify
on the simulator and save evidence under docs/part3/evidence/p5.
```

## What was built

| Tasks | Result |
| --- | --- |
| T401–T405 | Native modules and the notifications plugin. SQLite v6 (`goal`, `bodyweight`, settings columns, `notification_ids`, `set_row` rebuilt with the `warmup` phase). Cloud type rows. Phone sync for both types and the new settings fields. Profile rows. |
| T406–T408 | Goal evaluation (`src/domain/goals.ts`), repository CRUD and `goalProgress`, Goals list and editor. |
| T409–T411 | Bodyweight CRUD, target in settings, a screen with a trend, table, edit and delete. |
| T412–T414 | RFC 4180 CSV with a BOM, `buildExport` (sets, monthly, bodyweight), Export screen with a share sheet per file. |
| T415–T417 | `scheduler.ts` (reminders and rest alert; owns the ids), the `expo-notifications` adapter, a provider driven by change scopes that opens the tapped route, Reminders screen. |
| T418–T420 | `addWarmupSet`, phase-aware queries everywhere working sets are counted, W labels, and the summary shows warm-ups separately. |
| T421 | Simulator run with 10 screenshots and two sample CSV files. |

Result: 205 tests pass and 21 of 21 tasks are done.

## Defects found on the way (fixed in this PR)

| Defect | Origin | Fix |
| --- | --- | --- |
| Custom exercises were not re-owned when device data was claimed at sign-in | P3 | `claimDeviceData` re-owns exercises, goals and bodyweight; regression test |
| "Keep this phone's" sent a settings payload for exercise conflicts | P2/P3 | One `snapshotPayload` builder for all record types |
| A test helper for the v5 migration could not build a v4 database once v6 existed | P5 | `migrate(driver, upTo)` |
