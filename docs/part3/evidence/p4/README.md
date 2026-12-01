# P4 evidence — progress, muscle map and monthly report

iPhone 17 Pro simulator (iOS 26.5), development build, with 29 sample workouts left after the
P3 corrections. Today on the simulator is Tue, Dec 1 2026.

## Automated checks

- `npm run typecheck` and `npm run lint` are clean.
- `npm test`: 35 files, 186 tests.
  - `tests/domain/progress.test.ts` (13) checks against hand-computed values:
    - periods and Monday weeks;
    - kg/lb mixing converted from unrounded values;
    - reps-only and timed series;
    - zero-filled weeks and the partial current week;
    - the comparison sentence, including after an empty week;
    - four bench sets scoring chest 4.0 and shoulders and triceps 2.0;
    - primary wins over secondary; unmapped sets; bands;
    - an in-progress month on Dec 10 compared with Nov 1–10, and finished months capped at
      the shorter month;
    - milestones.
  - `tests/repository/progressQuery.test.ts` (3) covers:
    - only done working sets of finished workouts;
    - custom and archived exercises included;
    - deleting a set lowers the series and the chest score on the next read (SC-404).

## Quickstart scenarios on the simulator

| # | Scenario | Result | Screenshot |
| --- | --- | --- | --- |
| 1 | Profile → Progress → Bench, 12 weeks | Pass. 29 points, oldest first; summary "Nov 1: 1,230 kg; Nov 29: 1,480 kg (+20%). Best: 1,480 kg on Nov 26." | `01-profile.png`, `02-progress-exercise.png` |
| 2 | Tap the last point; Open workout | Pass. "Sun, Nov 29 · 1,480 kg", and the workout opened | `03-point-and-weekly.png` |
| 3 | Weekly volume | Pass. Monday weeks from Sep 7, zero-filled; "This week so far: 0 kg…" on Tuesday Dec 1 | `03-point-and-weekly.png` |
| 4 | Show numbers | Pass (table expands under each chart) | — |
| 5 | Muscle map, last 7 days; tap Chest | Pass. Chest 25 = 15 bench sets + 10 pushup sets, matching the data; contributions listed | `04`, `05` |
| 6 | Female figure | Pass. The map uses the female figure chosen in P3 | `04-muscle-map-female.png` |
| 7 | Monthly report, December (in progress) and November | Pass. December shows "In progress" and the empty state; November shows 29 sessions, 290 sets, 76,595 kg and two new bests | `06`, `07` |
| 8 | Delete a set, then return | Covered by `progressQuery.test.ts`; on the device the screens reload on focus through `useScoped` | — |
| 9 | 200 % text | Pass on Profile and Progress. SVG axis labels stay at chart size; the numbers are repeated in text and tables | `08`, `09` |

## Fixed during the run

- The region rows' text sat high in the row when it wrapped, so `alignContent` was added.
- "the first 1 days" now reads "the first day".
- The first report row no longer draws a divider above it.

## Not verified

- Scenario 8 on the device (unit-tested only).
- VoiceOver reading of the charts on a device. The labels exist in code, but no screen-reader
  run was recorded.
