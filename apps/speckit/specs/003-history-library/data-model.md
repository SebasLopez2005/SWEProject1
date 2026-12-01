# Data Model: History, Corrections and Exercise Library (P3)

This extends the P1 and P2 data models.

## SQLite migration v4

### exercise (new columns)

| Field | Type | Rules |
| --- | --- | --- |
| owner_id | text or null | Null for catalog rows; the owner for custom rows |
| custom | integer 0/1 | Default 0 |
| archived | integer 0/1 | Default 0. Archived rows are hidden from search and pickers, still shown in history |
| ever_used | integer 0/1 | Set to 1 in the transaction that completes a set using the exercise. A custom exercise's type is locked once this is 1 |
| name_key | text | Normalised name (case-folded, spaces removed). Backfilled for catalog rows |
| revision | integer | Default 0 |

- Partial unique index on `(owner_id, name_key) WHERE custom = 1`.
- Uniqueness against catalog names is checked in the repository (FR-310).

### settings (new column)

| Field | Type | Rules |
| --- | --- | --- |
| body_figure | text | `male` or `female`, default `male` (TR-07A) |

The settings snapshot payload gains `bodyFigure`. `contracts/outbox-operation.schema.json` is
extended accordingly; see contracts in this feature.

## Outbox and cloud

- New aggregate type `exercise`. The payload is
  `{ name, loggingType, primaryMuscles, secondaryMuscles, archived, everUsed }`.
- Cloud migration `20261202000000_p3_exercise.sql` adds `exercise` to the
  `sync_record.aggregate_type` check and to `apply_mutation`'s accepted types.
- Phone `apply.ts` writes remote exercise snapshots, and `SCOPES_FOR.exercise = ['exercises']`.

## Derived views

- **History row:** `{ id, workoutDate, names: string[] (up to 3), moreCount, doneSets }`.
- **Exercise history entry:** `{ workoutId, workoutDate, sets: SetView[] }`.

## Rules

- A finished workout keeps at least one done set. The last done set or entry cannot be removed
  (`LAST_SET`).
- A date change on a finished workout must not be in the future (P1 FR-011).
- Archive and unarchive are reversible. Deleting a custom exercise is allowed only when it has
  never been used (FW-13).
