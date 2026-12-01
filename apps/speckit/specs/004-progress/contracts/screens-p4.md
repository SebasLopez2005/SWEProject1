# Screens: P4

| Route | Contents | Refresh scopes |
| --- | --- | --- |
| `/settings` (Profile) | "Progress" section with three rows, then the existing settings | — |
| `/settings/progress` | Exercise chooser (picker in "Choose" mode), period chips, line chart with summary, selection text with "Open workout", "Show numbers" table; below it the weekly volume bar chart with its own summary, selection (lists the week's workouts) and table | `finishedWorkouts`, `exercises` |
| `/settings/muscles` | Period chips (7 days, 30 days, custom with from/to steppers), front and back figure shaded by band, legend, region list sorted by score (exact totals), tap a region to list contributions, unmapped count, explanatory note | `finishedWorkouts`, `exercises` |
| `/settings/report` | Month stepper (not after this month), "in progress" label, sessions / sets / volume with change against the previous month on equal days, milestones, empty state | `finishedWorkouts`, `exercises` |

Presentation rules (CONTRACTS):
- every chart has a one-sentence summary;
- fewer than two points says why there is no trend and still shows the value;
- tables list the same numbers as the chart;
- labels use the display unit;
- all targets are at least 44 pt;
- the screens are usable at 200 %.
