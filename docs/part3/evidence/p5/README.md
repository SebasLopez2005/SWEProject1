# P5 evidence — goals, export, bodyweight, reminders, rest alert and warm-ups

iPhone 17 Pro simulator (iOS 26.5), with the development client rebuilt for `expo-notifications`
and `expo-file-system`, and the P3/P4 sample data (29 workouts). Today on the simulator is Tue,
Dec 1 2026.

## Automated checks

- `npm run typecheck` and `npm run lint` are clean.
- `npm test`: 42 files, 206 tests (+20 in P5).

| Test file | Covers |
| --- | --- |
| `tests/domain/goals.test.ts` | TR-09's example: 230 lb × 3 fails; 102.1 kg × 5 meets 225 lb × 5; 102 kg is 99 %; ties; deadline (SC-501) |
| `tests/repository/goalsBodyweight.test.ts` | Goals recalculate after a deletion. Bodyweight keeps its original units. Future readings are refused. The target and reminders live in settings. Every operation is schema-valid (SC-502). |
| `tests/domain/csvExport.test.ts` | RFC 4180 quoting with a BOM. The export parses back: one row per set, original units, targets apart from actuals, and bodyweight only when chosen (SC-503). |
| `tests/notifications/scheduler.test.ts` | Reminders are replaced, not duplicated. Finishing a workout moves today's reminder to next week. Nothing is scheduled without permission. The rest alert is replaced on +30 s, removed on pause, and removed when turned off (SC-504). |
| `tests/repository/warmup.test.ts` | Warm-ups start no rest and add zero to the summary, history counts, progress, the muscle map and goals. `LAST_SET` counts only working sets (SC-505). |
| `tests/cloud/p5Types.test.ts` | Postgres accepts `goal` and `bodyweight` and feeds them to their owner only. |
| `tests/sync/p5Sync.test.ts` | Goals, bodyweight, the target and reminders reach a second phone, deletions included. Custom exercises, goals and bodyweight made before sign-up are kept. |

## Simulator scenarios

| # | Scenario | Result | Screenshot |
| --- | --- | --- | --- |
| 1 | New goal: Bench 80 kg × 5 | Pass. 93 %, with the best set 75 kg × 6 on Nov 26 and Open workout. An empty load showed "Enter a target load". | `02-goal-progress.png` |
| 3 | Bodyweight 80 kg (Nov 30) and 177 lb (Dec 1), display kg | Pass. The trend reads "80 kg → 80.3 kg"; the reading stays in lb. | `03-bodyweight-mixed-units.png` |
| 4 | Export the last 30 days, sets and reports; share, then cancel | Pass. 280 set rows (unique) and 2 monthly rows. The share sheet opened; cancelling showed "sets.csv was not shared." The files read back with Python's `csv` module. | `04`, `05`, `06`, `sample-sets.csv`, `sample-monthly.csv` |
| 5 | Reminders on, Sunday then Thursday at 18:00 | Pass. The system prompt was shown once and allowed. `device_state.notification_ids` held one request for Sunday, then two (Sunday and Thursday); the Sunday request was replaced, not added twice. | `07`, `08` |
| 6 | Rest alert on; record a working set; Skip | Pass. A rest request id was stored when the countdown started and removed on Skip. | `10-working-set-rest.png` |
| 6b | Rest alert while the app is in the background; tap it | Pass. The banner "Rest is over" appeared on the Home screen at the end of the countdown, and tapping it opened the workout showing "Rest done" (TR-13 notification half). | `11-rest-over-notification.png`, `12-notification-opens-workout.png` |
| 7 | Warm-up 40 kg × 10, then a working set | Pass. The row is labelled W, no rest started, and the working set is still numbered 1 with "Last time" prefill. | `09-warmup-no-rest.png` |

## Defects found and fixed in P5

- **Warm-ups counted as working sets:** the summary's "Save as routine" preview counted the warm-up as a working set (3 × 6 instead of 2 × 6), and a workout with only warm-ups could be finished. Both now count working sets only, with a test. Evidence: `13-summary-warmup.png` (the summary shows 2 sets + 1 warm-up and 900 kg).

- **P3 sync defect:** claiming device data at sign-in did not re-own custom exercises, so they
  vanished from search after sign-in. The claim now re-owns them along with goals and
  bodyweight. Discarding on sign-out removes them. Covered in `p5Sync.test.ts`.
- **P2 sync defect:** "Keep this phone's" sent a settings-shaped payload for exercise
  conflicts. All record types now use one snapshot builder (`snapshotPayload`).

## Deferred (written in the spec as Principle I requires)

- The TR-05 mobility and stretching block.
- The TR-13 Live Activity. The rest-end notification half of TR-13 is built.

## Release build check (all slices)

`npx expo run:ios --configuration Release --no-bundler` built and installed the app. It was
relaunched with no Metro process running.

- Profile shows every P4 and P5 entry. The Developer section and the development test server
  are absent, as gated ("Cloud sync isn't set up in this build").
- The muscle map read the live data: chest went from 25 to 27 after today's two working sets,
  with the warm-up excluded.

Screenshots: `14-release-muscle-map.png`, `15-release-profile.png`.
