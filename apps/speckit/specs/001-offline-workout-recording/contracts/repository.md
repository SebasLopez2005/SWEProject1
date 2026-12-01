# Contract: Workout repository (P1)

The only module that writes the on-device database. Screens and controllers call it; it never
calls the UI. Every mutating method runs one exclusive transaction that writes the aggregate and
one outbox row (`outbox-operation.schema.json`), then emits the listed change scopes. A mutation
that fails throws `RepositoryError` with a `code` and writes nothing.

Signatures are TypeScript-style for precision; the implementation may group them into classes.

## Reads

| Method | Returns | Requirement |
| --- | --- | --- |
| `getActiveWorkout()` | `Workout \| null` with entries and sets | FR-002, FR-014 |
| `getWorkout(id)` | `Workout` | FR-010 |
| `previousPerformance(exerciseId, beforeWorkoutId)` | `{ date, sets[] } \| null` from finished workouts | FR-007 |
| `suggestSet(entryId)` | prefill values per FR-006 | FR-006 |
| `searchExercises({ text, muscle?, limit })` | `Exercise[]`, recent first when text is empty | FR-018 |
| `listRoutines()` / `getRoutine(id)` | `Routine[]` / `Routine` | FR-019 |
| `getSettings()` | `Settings` | FR-028 |
| `getRestState()` | `RestState` | FR-027 |

## Mutations

| Method | Validation and effect | Scopes emitted |
| --- | --- | --- |
| `startWorkout({ date? })` | Fails `ACTIVE_EXISTS` if one is active; date not in the future | activeWorkout |
| `startFromRoutine(routineId)` | Snapshots items into entries and pending rows | activeWorkout |
| `addEntry(workoutId, exerciseId)` | Appends at the end; sets `last_used_at` | activeWorkout, exercises |
| `recordSet(entryId, setId \| null, actuals)` | Validates by logging type; marks done; may start rest | activeWorkout |
| `editSet(setId, actuals)` | Same validation | activeWorkout |
| `undoSet(setId)` | done → pending; clears rest if it started it | activeWorkout |
| `skipSet(setId)` / `unskipSet(setId)` | pending ↔ skipped | activeWorkout |
| `deleteSet(setId)` / `deleteEntry(entryId)` | Removes, renumbers, stores undo snapshot | activeWorkout |
| `undoDelete()` | Restores the last snapshot in place | activeWorkout |
| `setEntryUnit(entryId, unit)` | Unit for later rows; convert-or-keep is decided by the caller | activeWorkout |
| `finishWorkout(workoutId, { confirmSkips })` | Rules in data-model "Workout" transitions; fails `NOTHING_RECORDED` or `NEEDS_CONFIRMATION` with the pending count | activeWorkout, finishedWorkouts |
| `discardWorkout(workoutId)` | Deletes; writes a tombstone operation | activeWorkout |
| `saveRoutine(routine)` | Name and item rules; fails `DUPLICATE_NAME` | routines |
| `deleteRoutine(id)` | Workouts keep their snapshot | routines |
| `saveWorkoutAsRoutine(workoutId, { name, useResultsAsTargets })` | FR-025 | routines |
| `updateSettings(patch)` | Ranges from data-model | settings |
| `restControl(action)` | `pause`, `resume`, `add30`, `skip`; device state only, no outbox row | rest |

## Errors

`VALIDATION` (with field and allowed range), `ACTIVE_EXISTS`, `NOTHING_RECORDED`,
`NEEDS_CONFIRMATION` (with pending count), `DUPLICATE_NAME`, `NOT_FOUND`, `STORAGE` (write failed;
the caller keeps the user's values, FR-012).

## Change scopes (UI-05)

`activeWorkout`, `finishedWorkouts`, `routines`, `exercises`, `settings`, `rest`. A screen
subscribes only to the scopes it reads and reloads only while focused.
