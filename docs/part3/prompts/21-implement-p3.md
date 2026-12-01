# Prompt 21 — implement P3 history, corrections, exercise library and form guides (T201–T225)

- **Command:** `/speckit-implement` on `specs/003-history-library`, phase by phase.
- **Agent:** Claude Code, Claude Opus 5.5, running without supervision overnight. The owner
  asked for the recommended answer to every open question.
- **Date:** 2026-12-01.

## Prompt

```text
/speckit-implement
Implement specs/003-history-library tasks T201–T225 in order. Setup and foundation first
(dependencies, SQLite v4, the cloud `exercise` type, the History and Library tabs), then each
user story with its failing tests first. Reuse the P1 recording components for corrections; do
not fork them. Then rebuild the development client and run quickstart scenarios 1–8, including
200 % text, saving screenshots under docs/part3/evidence/p3. Record any defect you find in the
evidence and fix it in this PR.
```

## What was built

| Tasks | Result |
| --- | --- |
| T201–T205 | `expo-image`, `react-native-svg`, `react-native-body-highlighter` (MIT). SQLite v4 (exercise ownership columns, `name_key`, `ever_used`, `settings.body_figure`, outbox without a type check). Cloud `sync_aggregate_type` table and `exercise` type. Five tabs: Train, History, Library, Routines, Settings. |
| T206–T211 | Keyset-paged history with date and exercise filters; workout detail. |
| T212–T214 | Finished-workout editing through the same EntryCard and SetRow (no rest timer, no undo); date stepper; delete with a confirmation naming the date and set count; `LAST_SET` refusal. |
| T215–T216 | Exercise history on the exercise page, linked from every entry name. |
| T217–T220 | Custom exercises (create, duplicate check against catalog and own names, type locked after first use, rename, archive, delete when unused), synced as `exercise` records. Library tab with muscle and equipment filters. |
| T221–T224 | "How to perform": photos from the pinned catalog revision, numbered steps, front and back body figure (male or female), and a text summary of muscles. |
| T225 | Simulator run, 20 files of evidence (`docs/part3/evidence/p3`). |

Result: 170 tests pass and 25 of 25 P3 tasks are done.

## Decisions and corrections during implementation

| Item | Decision | Artifact |
| --- | --- | --- |
| A development database stuck at v4 without the outbox rebuild refused exercise operations | Migration v5 repeats the rebuild; a regression test builds the broken state. | `schema.ts`, `customExercises.test.ts` |
| Finished workouts have no undo, but the delete prompt promised one | EntryCard gets a `finished` flag and honest wording. | `EntryCard.tsx` |
| The body-figure toggle was planned (T222) but missing from Settings | Added a Male/Female control. | `settings/index.tsx` |
| The picker is reused as a history filter | Its title and row action read "Choose" when it is not adding to a workout. | `exercise-picker.tsx` |
