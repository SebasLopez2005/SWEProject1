# Contract: repository additions (P3)

| Method | Returns | Errors | Emits | Requirement |
| --- | --- | --- | --- | --- |
| `listHistory({ after?: { date, id }, from?, to?, exerciseId?, limit = 30 })` | `{ rows: HistoryRow[], next: { date, id } \| null }` | none | none | FR-301, FR-303 |
| `getWorkout(id)` (existing) | `WorkoutView` | `NOT_FOUND` | none | FR-302 |
| `changeWorkoutDate(workoutId, date)` | `WorkoutView` | `VALIDATION` (future or invalid) | finishedWorkouts | FR-304 |
| `editSet`, `recordSet`, `deleteSet`, `addEntry`, `deleteEntry` (existing) | as P1 | `LAST_SET` on a finished workout | finishedWorkouts for finished | FR-304, FR-305 |
| `deleteFinishedWorkout(workoutId)` | void | `NOT_FOUND` | finishedWorkouts | FR-306 |
| `exerciseHistory(exerciseId)` | `ExerciseSession[]` | none | none | FR-308 |
| `getExercise(id)` | `ExerciseView` (with custom, archived, everUsed) | `NOT_FOUND` | none | FR-315 |
| `searchExercises({ text, muscle?, equipment?, includeArchived?, limit? })` | `Exercise[]` | none | none | FR-314 |
| `saveCustomExercise({ id?, name, loggingType, primaryMuscles, secondaryMuscles })` | `ExerciseView` | `VALIDATION` (name, duplicate, type locked) | exercises | FR-309, FR-310, FR-312 |
| `setExerciseArchived(id, archived)` | `ExerciseView` | `VALIDATION` (not custom) | exercises, routines | FR-311 |
| `deleteCustomExercise(id)` | void | `VALIDATION` (used) | exercises | FR-311 |
| `updateSettings({ bodyFigure })` (existing) | `Settings` | `VALIDATION` | settings | FR-317 |

Every mutation writes one outbox snapshot in the same transaction (FR-307, FR-313).
