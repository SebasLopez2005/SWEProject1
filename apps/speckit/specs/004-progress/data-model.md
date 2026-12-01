# Data Model: Progress, Muscle Map and Monthly Report

P4 adds no tables. It reads the P1–P3 tables.

## Query: `loadProgressWorkouts(from: string | null, to: string)`

```sql
SELECT w.id, w.workout_date, e.exercise_id, x.name, x.logging_type, x.primary_muscles,
       x.secondary_muscles, s.actual_load_tenths, s.actual_unit, s.actual_reps, s.actual_seconds
FROM workout w
JOIN entry e ON e.workout_id = w.id
JOIN exercise x ON x.id = e.exercise_id
JOIN set_row s ON s.entry_id = e.id AND s.state = 'done' AND s.phase = 'working'
WHERE w.owner_id = ? AND w.state = 'finished' AND (? IS NULL OR w.workout_date >= ?) AND w.workout_date <= ?
ORDER BY w.workout_date, w.id, e.position, s.position
```

The query is grouped in TypeScript into `PWorkout { id, date, entries: PEntry[] }` and
`PEntry { exerciseId, exerciseName, loggingType, primary, secondary, sets: PSet[] }`. Archived
and custom exercises are included. The `phase = 'working'` filter keeps P5 warm-up and
mobility rows out of every P4 view (spec assumption).

## Derived values (pure, `src/domain/progress.ts`)

| Type | Fields | Rule |
| --- | --- | --- |
| `SeriesPoint` | `workoutId, date, value` | R31 |
| `WeekBucket` | `weekStart, value, workoutIds, partial` | R34 |
| `RegionScore` | `slug, score, band, contributions[]` | R33 |
| `MonthReport` | `month, inProgress, days, current, previous, milestones[]` | R34 |

`Period` is `'4w' | '12w' | '1y' | 'all'`. Finite periods are 28, 84 and 365 days ending
today. "All" starts at the earliest finished workout.
