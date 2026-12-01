# Research: History, Corrections and Exercise Library (P3)

The numbering continues the project (R1–R23 are in P1 and P2).

## R24. Navigation

- **Decision:** add two tabs, giving Train, History, Library, Routines and Settings (5, the iOS
  tab bar maximum before "More"). History holds the list, the detail and the edit screens.
  Library holds search, custom exercises, exercise history and "How to perform".
- **Rationale:** FW-14 and FW-16 are frequent destinations. P4 will turn Settings into "Profile",
  with progress and the muscle map, as TR-07 places the diagram "in Profile", so P4 needs no sixth
  tab.

## R25. Editing finished workouts with the same components

- **Decision:**
  - The existing set and entry mutations (`recordSet`, `editSet`, `deleteSet`, `addEntry`,
    `deleteEntry`) gain an editing mode for finished workouts.
  - On a finished workout, recording never starts rest and never touches the undo snapshot.
  - Removing the last done set or entry is refused with `LAST_SET` (FR-305).
  - `changeWorkoutDate` validates that the date is not in the future.
  - The edit screen reuses `EntryCard` and `SetRow`.
  - Every change queues the workout snapshot as before (FR-307, P2 sync unchanged).
- **Alternatives rejected:** a separate edit form (duplicating validation and UI); editing a
  copy and swapping it in (it breaks the stable id that sync relies on).

## R26. History paging and filters

- **Decision:** keyset pagination on `(workout_date DESC, id DESC)`, using the existing index
  `workout_history (owner_id, state, workout_date DESC, id)`. Pages hold 30. Filters are a `from`
  and `to` date (inclusive, as strings) and an exercise (an `EXISTS` on entries with done sets).
- **Rationale:** CONTRACTS.md asks for `(workoutDate, id)` pagination, so equal dates never skip
  or repeat rows (SC-301).

## R27. Custom exercises in the shared exercise table

- **Decision:** SQLite migration v4 adds these columns to `exercise`:
  - `owner_id`: null for catalog rows;
  - `custom` and `archived`: 0/1;
  - `ever_used`: 0/1, set when a set using it completes (CONTRACTS);
  - `name_key`: normalised name;
  - `revision`.

  Catalog rows get `name_key` backfilled. Uniqueness is checked in the repository against
  catalog rows plus the owner's custom rows (A-EX-2). A partial unique index on
  `(owner_id, name_key) WHERE custom = 1` stops races. Search shows catalog rows plus the
  current owner's non-archived custom rows.
- **Sync:** a new aggregate type, `exercise`. The cloud migration
  `20261202000000_p3_exercise.sql` extends the check constraint. Snapshots carry name, logging
  type, muscles, archived and `everUsed`. They upload in outbox order, and an exercise is always
  created before any set uses it, so it is sent first (CONTRACTS step 3).
- **Alternatives rejected:** a separate `custom_exercise` table (every join for names,
  previous performance and pickers would need a `UNION`).

## R28. Form photos

- **Decision:** `expo-image` 58 loads
  `https://raw.githubusercontent.com/yuhonas/free-exercise-db/<pinned rev>/exercises/<sourceId>/{0,1}.jpg`.
  A HEAD request on 2026-12-01 returned 200. It uses expo-image's memory and disk cache. A 1.5 s
  timer alternates the two images, and the alternation stops when Reduce Motion is on. If an image
  fails to load, the error state says "Photos need a connection; the steps below work offline".
  Custom exercises show no photo area.
- **Rationale:** photos stay at the pinned revision (Constitution I). Bundling about 1,700 images
  would add tens of MB.

## R29. Body figure

- **Decision:** `react-native-body-highlighter` 3.2 (MIT, uses `react-native-svg`). It draws
  anatomical front and back figures for male and female. A fixed table maps catalog muscles to
  figure slugs:

  | Catalog muscle | Figure slug |
  | --- | --- |
  | abdominals | abs, obliques |
  | adductors | adductors |
  | biceps | biceps |
  | calves | calves |
  | chest | chest |
  | forearms | forearm |
  | glutes | gluteal |
  | hamstrings | hamstring |
  | lats | upper-back |
  | lower back | lower-back |
  | middle back | upper-back |
  | neck | neck |
  | quadriceps | quadriceps |
  | shoulders | deltoids |
  | traps | trapezius |
  | triceps | triceps |
  | abductors | none (shown in the text list only) |

  Primary muscles use intensity 2 and secondary muscles intensity 1. There is always a text list
  of the muscles for screen readers. The male/female choice is `settings.body_figure`, which
  syncs as part of the settings snapshot.
- **Note on Constitution VII:** the Part 2 Repwise app also used this open-source package.
  Principle VII forbids copying the Part 2 apps' code, not using the same public dependency. The
  component code here is new.
- **Alternatives rejected:** hand-drawn shapes (the owner rejected these in Part 2 round 2);
  bundling a commercial anatomy set (licensing).

## R30. Exercise history and "Last time" consistency

- **Decision:** `exerciseHistory(exerciseId)` reads done sets of finished workouts, newest first,
  through the same `mapSet` path as previous performance. Corrections and deletions emit
  `finishedWorkouts`, which every history and previous-performance view listens to (SC-302,
  SC-303).
