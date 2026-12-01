# P3 evidence — history, corrections, exercise library and form guides

All runs: iPhone 17 Pro simulator (iOS 26.5), development build rebuilt with the P3 native
modules (`expo-image`, `react-native-svg`, `react-native-body-highlighter`). The data comes from
Settings → Developer → Add 30 sample workouts.

## Automated checks

- `npm run typecheck` and `npm run lint` are clean.
- `npm test`: 33 files, 170 tests.
  - history paging with equal dates, and filters (`tests/repository/history.test.ts`);
  - corrections on finished workouts, the `LAST_SET` refusal, date change and delete
    (`corrections.test.ts`);
  - custom exercises, including the v5 migration regression found below (`customExercises.test.ts`);
  - muscle-to-figure mapping (`tests/domain/muscles.test.ts`);
  - the cloud `exercise` type in Postgres (`tests/cloud/exerciseType.test.ts`), and exercise sync
    (`tests/sync/exerciseSync.test.ts`).

## Quickstart scenarios on the simulator

| # | Scenario | Result | Screenshot |
| --- | --- | --- | --- |
| 1 | 30 sample workouts, History | Pass. Rows by date with set counts and exercise names. | `01-history-list.png` |
| 2 | Filter by exercise, then clear | Pass. Filter chip and Clear shown. The picker title now reads "Choose exercise" in filter mode (fixed during the run). | `02-history-filter.png` |
| 3 | Open a workout, edit it | Pass. The date moved from Nov 30 to Nov 29, and two sets were deleted. History shows 8 sets on the moved workout. Exercise history shows the corrected sets. | `03`, `04`, `05`, `06`, `10` |
| 4 | Delete the only done set | Not run on the simulator; covered by `corrections.test.ts` (`LAST_SET`). | — |
| 5 | Delete a workout | Pass. The confirmation names the date and the set count. 30 → 29 workouts; no orphan rows (checked in SQLite). | `17-delete-workout-confirm.png` |
| 6 | New custom exercise; duplicate name; archive | Pass. "Ring Dips" was refused because the catalog has it. "Gymnastic Ring Dips" (reps, chest main, triceps also) saved and opened its page. Archive switched to "Restore from archive". Logging a set and renaming were not run on the simulator (unit-tested). | `11`–`14` |
| 7 | How to perform; male and female figure | Pass. Photos from the pinned catalog revision, numbered steps, front and back figure. The female toggle persists to settings. Airplane-mode copy was not run. | `08`, `09`, `09b` |
| 8 | 200 % text on History and Library | Pass. Rows wrap; filter chips scroll sideways. | `15`, `16` |

The Settings screen gained the body-figure toggle (T222) during this run, because it had been
missed. Screenshot: `00-settings-body-figure.png`.

## Defects found and fixed during the run

| Defect | Fix |
| --- | --- |
| Creating a custom exercise failed with "Not saved". The development database had reached migration v4 before the outbox rebuild was added to v4, so the old type check refused `exercise` operations. | Migration v5 repeats the rebuild (it is harmless on correct databases), plus a regression test. |
| Deleting a set on a finished workout said "You can undo right after", but finished workouts have no undo. | EntryCard takes `finished` and says "This cannot be undone." |
| The form's example name "Ring Dips" is a catalog exercise. | Example changed to "Tempo Goblet Squat". |
| Settings footer still said "No account is needed in this version" after P2. | Text updated. |
| The body-figure setting had no control. | A Male/Female control was added in Settings. |

## Not verified

- Scenario 7 offline (airplane mode), and scenario 4 on the device (unit-tested only).
- The live Supabase project, as in P2.
