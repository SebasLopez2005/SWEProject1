# Data Model: P5

## SQLite v6

```sql
CREATE TABLE goal (
  id TEXT PRIMARY KEY, owner_id TEXT NOT NULL, exercise_id TEXT NOT NULL REFERENCES exercise (id),
  target_load_tenths INTEGER NOT NULL CHECK (target_load_tenths BETWEEN 1 AND 9999),
  target_unit TEXT NOT NULL CHECK (target_unit IN ('kg', 'lb')),
  min_reps INTEGER NOT NULL CHECK (min_reps BETWEEN 1 AND 999),
  deadline TEXT, created_at INTEGER NOT NULL, revision INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE bodyweight (
  id TEXT PRIMARY KEY, owner_id TEXT NOT NULL,
  reading_date TEXT NOT NULL, load_tenths INTEGER NOT NULL CHECK (load_tenths BETWEEN 1 AND 9999),
  unit TEXT NOT NULL CHECK (unit IN ('kg', 'lb')), created_at INTEGER NOT NULL, revision INTEGER NOT NULL DEFAULT 0
);
ALTER TABLE settings ADD COLUMN bw_target_tenths INTEGER;     -- with bw_target_unit, bw_target_date
ALTER TABLE settings ADD COLUMN reminders_enabled INTEGER NOT NULL DEFAULT 0;
ALTER TABLE settings ADD COLUMN reminder_days TEXT NOT NULL DEFAULT '[]';   -- JSON [1..7], 1 = Sunday (Expo weekday)
ALTER TABLE settings ADD COLUMN reminder_time TEXT NOT NULL DEFAULT '18:00';
ALTER TABLE settings ADD COLUMN rest_alert INTEGER NOT NULL DEFAULT 0;
ALTER TABLE device_state ADD COLUMN notification_ids TEXT NOT NULL DEFAULT '{}'; -- {"reminders":{weekday:id},"rest":id}
-- set_row rebuilt with phase IN ('warmup', 'working')
```

## Payloads (outbox schema v1, new definitions)

- `goal`: `{ id, exerciseId, targetLoadTenths, targetUnit, minReps, deadline, deleted? }`
- `bodyweight`: `{ id, date, loadTenths, unit, deleted? }`
- `settings` gains `bodyweightTarget`, `reminders`, `restAlert`.
- Workout set `phase` may be `warmup`.

## Cloud

`insert into public.sync_aggregate_type values ('goal'), ('bodyweight')`. No other change.
