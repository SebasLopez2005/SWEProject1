# Data Model: Offline Workout Recording (P1)

Phase 1 output of `/speckit-plan`. Logical model for the on-device database. It follows the Part 2
diagrams `docs/part2/design/diagrams/04-data-model.mmd` and `05-training-data.mmd`, reduced to P1.
All owned tables carry `owner_id` (`device` in P1, see research R5) and are written only through
the repository in one transaction together with an `outbox` row.

## Entities

### profile (one row)

| Field | Type | Rules |
| --- | --- | --- |
| owner_id | text | `device` in P1. Reassigned once to the first signed-in user in P2 (clarification 2). |
| owner_kind | text | `device` or `account`. |
| catalog_version | text | Pinned catalog revision seeded last. |
| schema_version | integer | Incremented by each migration. |

### settings (one row per owner)

| Field | Type | Rules |
| --- | --- | --- |
| unit | text | `kg` or `lb`; null until chosen on first launch (FR-028). |
| show_equivalent | integer (bool) | Default on (FR-030). |
| text_scale | integer | 100, 125, 150, 175 or 200 (FR-032). |
| default_rest_s | integer | 15–600, default 120 (FR-026). |

### exercise (catalog, read-only in P1)

| Field | Type | Rules |
| --- | --- | --- |
| id | text | UUID v5 of the source ID (research R4). |
| source_id | text | Free Exercise DB `id`; kept for attribution. |
| name | text | Display name. |
| logging_type | text | `weight_reps`, `reps` or `seconds` (research R6). Immutable. |
| category, equipment | text | From the catalog; equipment may be `unknown`. |
| primary_muscles, secondary_muscles | text (JSON array) | Used by search filters (FR-018). |
| instructions | text | Stored for P3's form guide. |
| last_used_at | integer | Epoch ms; drives "recent first" (FR-018). Device-only, not synced. |

### workout

| Field | Type | Rules |
| --- | --- | --- |
| id | text | UUID. |
| owner_id | text | |
| workout_date | text | `YYYY-MM-DD`, never in the future (FR-011). Unchanged by timezone changes. |
| state | text | `active` or `finished`. At most one `active` per owner (FR-002). |
| started_at, finished_at | integer | Epoch ms; null for an earlier-date workout (FR-011). |
| last_set_at | integer | Time of the latest recorded set; ends duration for **Finish now** (FR-014). |
| routine_id, routine_name | text | Snapshot of the source routine, if any (FR-021). |
| revision | integer | 0 in P1; server revision from P2. |

### entry

| Field | Type | Rules |
| --- | --- | --- |
| id, workout_id | text | Cascade-delete with the workout. |
| exercise_id | text | References `exercise`. |
| position | integer | Order within the workout; contiguous after removal. |
| unit | text | `kg` or `lb` for this entry (FR-031). |
| rest_mode | text | `default`, `custom` or `off`. |
| rest_s | integer | When `custom`, 15–600. |
| planned | integer (bool) | From a routine snapshot. |

### set_row

| Field | Type | Rules |
| --- | --- | --- |
| id, entry_id | text | |
| position | integer | Renumbered after deletion (FR-008). |
| phase | text | `working` in P1 (warm-up is TR-04, not in this slice). |
| state | text | `pending`, `done` or `skipped` (FR-022). |
| target_reps, target_seconds | integer | Planned rows only; one of them by logging type. |
| target_load_tenths, target_unit | integer, text | Optional planned load. |
| target_rir_min, target_rir_max | integer | Optional, 0–5, min ≤ max. |
| actual_load_tenths, actual_unit | integer, text | 0–9999 in the entered unit; required for `weight_reps` when done. |
| actual_reps | integer | 1–999 when done for `weight_reps` or `reps`. |
| actual_seconds | integer | ≥ 1 when done for `seconds`. |
| actual_rir | integer | Optional, 0–5. |
| completed_at | integer | Epoch ms when marked done. |

A `pending` or `skipped` row has no recorded actual values; editable draft values live in the
screen until the row is recorded. Exception (changed during T048): undoing a `done` row keeps its
last actual values in the row as the draft, so scenario 6 of User Story 2 ("values still
editable") holds after a restart. Only `done` rows count toward totals, history and prefill.

### routine and routine_item

| Field | Type | Rules |
| --- | --- | --- |
| routine.id, name | text | Name 1–60 characters, unique per owner ignoring case and spaces (FR-019). |
| routine.created_at, updated_at, revision | integer | |
| routine_item.routine_id, position, exercise_id | text, integer, text | Ordered exercises. |
| routine_item.set_count | integer | 1–20 (FR-020). |
| routine_item.target_reps / target_seconds | integer | One, matching the exercise's logging type. |
| routine_item.target_load_tenths, target_unit | integer, text | Optional. |
| routine_item.target_rir_min, target_rir_max | integer | Optional, 0–5, min ≤ max. |
| routine_item.rest_mode, rest_s | text, integer | `default`, `custom` (15–600) or `off`. |

### device_state (one row, not synced)

| Field | Type | Rules |
| --- | --- | --- |
| rest_set_id | text | The set that started the countdown, or null. |
| rest_deadline_at | integer | Epoch ms while running. |
| rest_remaining_ms | integer | While paused. |
| undo_snapshot | text (JSON) | Last deleted set or entry, cleared by the next change to the workout or by leaving the workout screen (FR-008). |

### outbox (pending changes)

| Field | Type | Rules |
| --- | --- | --- |
| operation_id | text | UUID, primary key. |
| local_seq | integer | Monotonic per owner. |
| owner_id | text | |
| aggregate_type | text | `workout`, `routine` or `settings`. |
| aggregate_id | text | |
| base_revision | integer | 0 in P1. |
| schema_version | integer | |
| timezone | text | IANA name of the device at write time. |
| payload | text (JSON) | Full aggregate snapshot, see `contracts/outbox-operation.schema.json`. |
| created_at | integer | Epoch ms. |

## Relationships

- workout 1–N entry 1–N set_row; entry N–1 exercise.
- routine 1–N routine_item N–1 exercise.
- workout N–1 routine by snapshot only: deleting or editing the routine never changes a workout
  (FR-021).
- Every mutation of workout, routine or settings writes exactly one outbox row in the same
  transaction (FR-013).

## State transitions

### Workout

```text
(none) --start / start from routine / log earlier date--> active
active --finish (rules below)--> finished
active --discard (confirmed)--> deleted (row removed; outbox row with a tombstone)
```

- Finish ad hoc: at least one `done` set; entries without done sets are removed (FR-009).
- Finish planned: at least one `done` working set and a confirmation; remaining `pending` rows
  become `skipped` (FR-024).
- Finish now from the resume prompt: same rules; `finished_at` = `last_set_at` (FR-014).

### Set row

```text
pending --record (valid actuals)--> done
done --undo--> pending (actuals kept as editable draft)
pending --skip--> skipped
skipped --unskip--> pending
any --delete (confirmed)--> removed (undo restores it until the next change or leaving the screen)
```

### Rest countdown

```text
idle --working set recorded and another working set remains--> running(deadline)
running --pause--> paused(remaining) --resume--> running
running|paused --add 30 s--> same state, +30 s
running|paused --skip / source set undone / workout finished or discarded--> idle
running --deadline passed--> finished (shown as done, never negative)
```

## Validation summary

| Rule | Source |
| --- | --- |
| Weight 0–999.9 in the entered unit (stored 0–9999 tenths) | FR-005, CONTRACTS |
| Reps 1–999, seconds ≥ 1, whole numbers | FR-005 |
| RIR 0–5 whole numbers; target min ≤ max | FR-005, FR-020, clarification 5 |
| Workout date not after today in the device timezone | FR-011 |
| Routine name 1–60 characters, unique ignoring case and spaces | FR-019 |
| Set count 1–20 per routine item | FR-020 |
| Default rest 15–600 s | FR-026, clarification 4 |
| One active workout per owner | FR-002 |
