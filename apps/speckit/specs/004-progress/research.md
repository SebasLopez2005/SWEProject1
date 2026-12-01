# Research: Progress, Muscle Map and Monthly Report

Numbering continues from P3 (R30).

## R31. What a point means and how units mix

- **Decision:** a point is one finished workout. Its value is the sum over the exercise's done
  sets of `load × reps` in the display unit for weighted exercises, total reps for reps-only, and
  total seconds for timed ones. Each set converts from its stored tenths and unit to the display
  unit without rounding; only the label is rounded (Constitution IV). Two entries of the same
  exercise in one workout add into one point.
- **Alternatives rejected:** estimated 1RM (the design lists volume first, and 1RM formulas
  disagree for high reps); one point per entry (two points on one date confuse the line).

## R32. Charts

- **Decision:** our own `LineChart` and `BarChart` on `react-native-svg` (already installed for
  the body figure). The axis has 4 labelled ticks. Points and bars are at least 44 pt wide as
  touch targets, and the selection is shown as text below the chart. Each chart has a sentence
  summary and a `DataTable` under a "Show numbers" button.
- **Alternatives rejected:** `victory-native` (pulls Skia and Reanimated for two charts);
  `react-native-gifted-charts` (unneeded features, and accessibility still has to be added).

## R33. Muscle-map scoring

- **Decision:** the design's proposal unchanged. Each done working set adds 1.0 to each primary
  region and 0.5 to each secondary region, through the P3 `MUSCLE_TO_SLUGS` table. A region that
  is both primary and secondary for one exercise counts once, at 1.0. Bands are 0, >0–<3, 3–<6,
  6–<10 and 10+, drawn with intensities 0–4 on the figure. Exercises with no mappable muscles
  are counted as "unmapped sets".
- **Rationale:** the result is explainable; the screen says "estimated training volume by
  region, from your set logs and the catalog's muscle tags".

## R34. Weeks and months

- **Decision:** weeks start on Monday (SCOPE.md). `weekStart(date)` works on the calendar-date
  string, so a timezone change never moves a workout. The weekly chart is zero-filled across the
  period. The current week is marked partial and labelled "This week so far". The comparison
  uses the last two buckets; when the earlier one is zero it shows the absolute difference
  instead of a percentage.
- **Month report:** the current month compares days 1..today with the same days of the previous
  month, capped at the previous month's length. Finished months compare whole months.
- **Milestones:** a set's load converted to kg (unrounded) that beats every earlier best for that
  exercise. Only the month's best set per exercise is listed; the very first time an exercise is
  logged is not a milestone.

## R35. Where the screens live

- **Decision:** the Settings tab is renamed Profile. Its first section, "Progress", links to
  Progress, Muscle map and Monthly report; the existing settings follow. Routes are
  `/settings/progress`, `/settings/muscles` and `/settings/report` in the same stack.
- **Alternative rejected:** a sixth tab (iOS shows at most five before "More").

## R36. Refresh

- **Decision:** every P4 screen reloads on the `finishedWorkouts` and `exercises` change scopes
  (the bus P1 and P2 already publish from corrections, deletions and sync). There is no cache to
  invalidate. The query plus computation is measured with the dev `[perf]` log.
