// T014 — migrations for every table in specs/001-offline-workout-recording/data-model.md.
// Shared by the app and the tests, so both run the same SQL (research R3).
import type { SqlDriver } from './driver';

export const SCHEMA_VERSION = 1; // outbox payload schema; bump only when payload shapes change

const V1 = `
CREATE TABLE profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  owner_id TEXT NOT NULL,
  owner_kind TEXT NOT NULL CHECK (owner_kind IN ('device', 'account')),
  catalog_version TEXT,
  schema_version INTEGER NOT NULL
);

CREATE TABLE settings (
  owner_id TEXT PRIMARY KEY,
  unit TEXT CHECK (unit IN ('kg', 'lb')),
  show_equivalent INTEGER NOT NULL DEFAULT 1 CHECK (show_equivalent IN (0, 1)),
  text_scale INTEGER NOT NULL DEFAULT 100 CHECK (text_scale IN (100, 125, 150, 175, 200)),
  default_rest_s INTEGER NOT NULL DEFAULT 120 CHECK (default_rest_s BETWEEN 15 AND 600)
);

CREATE TABLE exercise (
  id TEXT PRIMARY KEY,
  source_id TEXT NOT NULL,
  name TEXT NOT NULL,
  logging_type TEXT NOT NULL CHECK (logging_type IN ('weight_reps', 'reps', 'seconds')),
  category TEXT NOT NULL,
  equipment TEXT NOT NULL,
  primary_muscles TEXT NOT NULL DEFAULT '[]',
  secondary_muscles TEXT NOT NULL DEFAULT '[]',
  instructions TEXT NOT NULL DEFAULT '',
  last_used_at INTEGER
);
CREATE INDEX exercise_recent ON exercise (last_used_at DESC);

CREATE TABLE workout (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  workout_date TEXT NOT NULL CHECK (workout_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  state TEXT NOT NULL CHECK (state IN ('active', 'finished')),
  started_at INTEGER,
  finished_at INTEGER,
  last_set_at INTEGER,
  routine_id TEXT,
  routine_name TEXT,
  revision INTEGER NOT NULL DEFAULT 0
);
-- FR-002: at most one active workout per owner.
CREATE UNIQUE INDEX workout_one_active ON workout (owner_id) WHERE state = 'active';
CREATE INDEX workout_history ON workout (owner_id, state, workout_date DESC, id);

CREATE TABLE entry (
  id TEXT PRIMARY KEY,
  workout_id TEXT NOT NULL REFERENCES workout (id) ON DELETE CASCADE,
  exercise_id TEXT NOT NULL REFERENCES exercise (id),
  position INTEGER NOT NULL CHECK (position >= 1),
  unit TEXT NOT NULL CHECK (unit IN ('kg', 'lb')),
  rest_mode TEXT NOT NULL DEFAULT 'default' CHECK (rest_mode IN ('default', 'custom', 'off')),
  rest_s INTEGER CHECK (rest_s IS NULL OR rest_s BETWEEN 15 AND 600),
  planned INTEGER NOT NULL DEFAULT 0 CHECK (planned IN (0, 1))
);
CREATE INDEX entry_workout ON entry (workout_id, position);
CREATE INDEX entry_exercise ON entry (exercise_id);

CREATE TABLE set_row (
  id TEXT PRIMARY KEY,
  entry_id TEXT NOT NULL REFERENCES entry (id) ON DELETE CASCADE,
  position INTEGER NOT NULL CHECK (position >= 1),
  phase TEXT NOT NULL DEFAULT 'working' CHECK (phase IN ('working')),
  state TEXT NOT NULL CHECK (state IN ('pending', 'done', 'skipped')),
  target_reps INTEGER CHECK (target_reps IS NULL OR target_reps BETWEEN 1 AND 999),
  target_seconds INTEGER CHECK (target_seconds IS NULL OR target_seconds >= 1),
  target_load_tenths INTEGER CHECK (target_load_tenths IS NULL OR target_load_tenths BETWEEN 0 AND 9999),
  target_unit TEXT CHECK (target_unit IS NULL OR target_unit IN ('kg', 'lb')),
  target_rir_min INTEGER CHECK (target_rir_min IS NULL OR target_rir_min BETWEEN 0 AND 5),
  target_rir_max INTEGER CHECK (target_rir_max IS NULL OR target_rir_max BETWEEN 0 AND 5),
  actual_load_tenths INTEGER CHECK (actual_load_tenths IS NULL OR actual_load_tenths BETWEEN 0 AND 9999),
  actual_unit TEXT CHECK (actual_unit IS NULL OR actual_unit IN ('kg', 'lb')),
  actual_reps INTEGER CHECK (actual_reps IS NULL OR actual_reps BETWEEN 1 AND 999),
  actual_seconds INTEGER CHECK (actual_seconds IS NULL OR actual_seconds >= 1),
  actual_rir INTEGER CHECK (actual_rir IS NULL OR actual_rir BETWEEN 0 AND 5),
  completed_at INTEGER,
  CHECK (target_rir_min IS NULL OR target_rir_max IS NULL OR target_rir_min <= target_rir_max)
);
CREATE INDEX set_entry ON set_row (entry_id, position);

CREATE TABLE routine (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 60),
  name_key TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  revision INTEGER NOT NULL DEFAULT 0
);
-- FR-019: unique per owner ignoring case and spaces.
CREATE UNIQUE INDEX routine_name ON routine (owner_id, name_key);

CREATE TABLE routine_item (
  id TEXT PRIMARY KEY,
  routine_id TEXT NOT NULL REFERENCES routine (id) ON DELETE CASCADE,
  position INTEGER NOT NULL CHECK (position >= 1),
  exercise_id TEXT NOT NULL REFERENCES exercise (id),
  set_count INTEGER NOT NULL CHECK (set_count BETWEEN 1 AND 20),
  target_reps INTEGER CHECK (target_reps IS NULL OR target_reps BETWEEN 1 AND 999),
  target_seconds INTEGER CHECK (target_seconds IS NULL OR target_seconds >= 1),
  target_load_tenths INTEGER CHECK (target_load_tenths IS NULL OR target_load_tenths BETWEEN 0 AND 9999),
  target_unit TEXT CHECK (target_unit IS NULL OR target_unit IN ('kg', 'lb')),
  target_rir_min INTEGER CHECK (target_rir_min IS NULL OR target_rir_min BETWEEN 0 AND 5),
  target_rir_max INTEGER CHECK (target_rir_max IS NULL OR target_rir_max BETWEEN 0 AND 5),
  rest_mode TEXT NOT NULL DEFAULT 'default' CHECK (rest_mode IN ('default', 'custom', 'off')),
  rest_s INTEGER CHECK (rest_s IS NULL OR rest_s BETWEEN 15 AND 600),
  CHECK (target_rir_min IS NULL OR target_rir_max IS NULL OR target_rir_min <= target_rir_max)
);
CREATE INDEX routine_item_order ON routine_item (routine_id, position);

-- Device-only state: never synced (CONTRACTS.md).
CREATE TABLE device_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  rest_set_id TEXT,
  rest_deadline_at INTEGER,
  rest_remaining_ms INTEGER,
  undo_snapshot TEXT
);

-- Pending changes for P2 upload (FR-013, contracts/outbox-operation.schema.json).
CREATE TABLE outbox (
  operation_id TEXT PRIMARY KEY,
  local_seq INTEGER NOT NULL,
  owner_id TEXT NOT NULL,
  aggregate_type TEXT NOT NULL CHECK (aggregate_type IN ('workout', 'routine', 'settings')),
  aggregate_id TEXT NOT NULL,
  base_revision INTEGER NOT NULL DEFAULT 0,
  schema_version INTEGER NOT NULL,
  timezone TEXT NOT NULL,
  payload TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX outbox_seq ON outbox (owner_id, local_seq);

INSERT INTO profile (id, owner_id, owner_kind, catalog_version, schema_version)
  VALUES (1, 'device', 'device', NULL, 1);
INSERT INTO settings (owner_id) VALUES ('device');
INSERT INTO device_state (id) VALUES (1);
`;

// T106 — P2 sync bookkeeping (specs/002-account-sync/data-model.md, research R18).
const V2 = `
CREATE TABLE sync_record (
  owner_id TEXT NOT NULL,
  aggregate_type TEXT NOT NULL,
  aggregate_id TEXT NOT NULL,
  server_revision INTEGER NOT NULL DEFAULT 0 CHECK (server_revision >= 0),
  -- The operation sent but not yet acknowledged; resent unchanged first so a lost reply
  -- never turns into a conflict with this phone's own write (SC-202).
  inflight_operation_id TEXT,
  inflight_base INTEGER,
  PRIMARY KEY (owner_id, aggregate_type, aggregate_id)
);

CREATE TABLE sync_conflict (
  owner_id TEXT NOT NULL,
  aggregate_type TEXT NOT NULL,
  aggregate_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('revision', 'active', 'rejected')),
  reason TEXT NOT NULL,
  remote_payload TEXT,
  remote_revision INTEGER,
  remote_deleted INTEGER NOT NULL DEFAULT 0 CHECK (remote_deleted IN (0, 1)),
  created_at INTEGER NOT NULL,
  PRIMARY KEY (owner_id, aggregate_type, aggregate_id)
);

CREATE TABLE sync_state (
  owner_id TEXT PRIMARY KEY,
  cursor INTEGER NOT NULL DEFAULT 0,
  last_synced_at INTEGER,
  status TEXT NOT NULL DEFAULT 'idle' CHECK (status IN ('idle', 'syncing', 'offline', 'needs_sign_in', 'error')),
  last_error TEXT
);

ALTER TABLE profile ADD COLUMN account_email TEXT;
CREATE INDEX outbox_aggregate ON outbox (owner_id, aggregate_type, aggregate_id, local_seq);
`;

// v3 — removes rows orphaned while foreign keys were off inside transactions on the device
// (expoDriver fix above). Node tests always had foreign keys on, which is why tests missed it.
const V3 = `
DELETE FROM set_row WHERE entry_id NOT IN (SELECT id FROM entry);
DELETE FROM entry WHERE workout_id NOT IN (SELECT id FROM workout);
DELETE FROM routine_item WHERE routine_id NOT IN (SELECT id FROM routine);
`;

// v4 — P3 custom exercises and the body-figure setting (specs/003-history-library/data-model.md).
const V4 = `
ALTER TABLE exercise ADD COLUMN owner_id TEXT;
ALTER TABLE exercise ADD COLUMN custom INTEGER NOT NULL DEFAULT 0 CHECK (custom IN (0, 1));
ALTER TABLE exercise ADD COLUMN archived INTEGER NOT NULL DEFAULT 0 CHECK (archived IN (0, 1));
ALTER TABLE exercise ADD COLUMN ever_used INTEGER NOT NULL DEFAULT 0 CHECK (ever_used IN (0, 1));
ALTER TABLE exercise ADD COLUMN name_key TEXT NOT NULL DEFAULT '';
ALTER TABLE exercise ADD COLUMN revision INTEGER NOT NULL DEFAULT 0;
UPDATE exercise SET name_key = lower(replace(replace(name, ' ', ''), char(9), ''));
UPDATE exercise SET ever_used = 1 WHERE id IN (SELECT e.exercise_id FROM entry e JOIN set_row s ON s.entry_id = e.id WHERE s.state = 'done');
CREATE UNIQUE INDEX exercise_custom_name ON exercise (owner_id, name_key) WHERE custom = 1;
CREATE INDEX exercise_name_key ON exercise (name_key);
ALTER TABLE settings ADD COLUMN body_figure TEXT NOT NULL DEFAULT 'male' CHECK (body_figure IN ('male', 'female'));

-- The outbox type check moves to the repository (sync/types.ts) so later slices can add record
-- types without rebuilding this table again.
CREATE TABLE outbox_v4 (
  operation_id TEXT PRIMARY KEY,
  local_seq INTEGER NOT NULL,
  owner_id TEXT NOT NULL,
  aggregate_type TEXT NOT NULL,
  aggregate_id TEXT NOT NULL,
  base_revision INTEGER NOT NULL DEFAULT 0,
  schema_version INTEGER NOT NULL,
  timezone TEXT NOT NULL,
  payload TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
INSERT INTO outbox_v4 SELECT operation_id, local_seq, owner_id, aggregate_type, aggregate_id, base_revision, schema_version, timezone, payload, created_at FROM outbox;
DROP TABLE outbox;
ALTER TABLE outbox_v4 RENAME TO outbox;
CREATE UNIQUE INDEX outbox_seq ON outbox (owner_id, local_seq);
CREATE INDEX outbox_aggregate ON outbox (owner_id, aggregate_type, aggregate_id, local_seq);
`;

// v5 — repeat the v4 outbox rebuild. Development databases that reached v4 before the rebuild
// was added kept the old type check, which refused exercise operations (found on the simulator
// during P3 verification). Rebuilding again is harmless on databases that are already correct.
const V5 = `
CREATE TABLE outbox_v5 (
  operation_id TEXT PRIMARY KEY,
  local_seq INTEGER NOT NULL,
  owner_id TEXT NOT NULL,
  aggregate_type TEXT NOT NULL,
  aggregate_id TEXT NOT NULL,
  base_revision INTEGER NOT NULL DEFAULT 0,
  schema_version INTEGER NOT NULL,
  timezone TEXT NOT NULL,
  payload TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
INSERT INTO outbox_v5 SELECT operation_id, local_seq, owner_id, aggregate_type, aggregate_id, base_revision, schema_version, timezone, payload, created_at FROM outbox;
DROP TABLE outbox;
ALTER TABLE outbox_v5 RENAME TO outbox;
CREATE UNIQUE INDEX outbox_seq ON outbox (owner_id, local_seq);
CREATE INDEX outbox_aggregate ON outbox (owner_id, aggregate_type, aggregate_id, local_seq);
`;

// v6 — P5 (specs/005-goals-export/data-model.md): goals, bodyweight, settings for the
// bodyweight target, reminders and the rest alert, device-only notification ids, and set_row
// rebuilt so phase may be 'warmup' (TR-04, research R43). Nothing references set_row.
const V6 = `
CREATE TABLE goal (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  exercise_id TEXT NOT NULL REFERENCES exercise (id),
  target_load_tenths INTEGER NOT NULL CHECK (target_load_tenths BETWEEN 1 AND 9999),
  target_unit TEXT NOT NULL CHECK (target_unit IN ('kg', 'lb')),
  min_reps INTEGER NOT NULL CHECK (min_reps BETWEEN 1 AND 999),
  deadline TEXT CHECK (deadline IS NULL OR deadline GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  created_at INTEGER NOT NULL,
  revision INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX goal_owner ON goal (owner_id, created_at);

CREATE TABLE bodyweight (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  reading_date TEXT NOT NULL CHECK (reading_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  load_tenths INTEGER NOT NULL CHECK (load_tenths BETWEEN 1 AND 9999),
  unit TEXT NOT NULL CHECK (unit IN ('kg', 'lb')),
  created_at INTEGER NOT NULL,
  revision INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX bodyweight_owner ON bodyweight (owner_id, reading_date);

ALTER TABLE settings ADD COLUMN bw_target_tenths INTEGER CHECK (bw_target_tenths IS NULL OR bw_target_tenths BETWEEN 1 AND 9999);
ALTER TABLE settings ADD COLUMN bw_target_unit TEXT CHECK (bw_target_unit IS NULL OR bw_target_unit IN ('kg', 'lb'));
ALTER TABLE settings ADD COLUMN bw_target_date TEXT;
ALTER TABLE settings ADD COLUMN reminders_enabled INTEGER NOT NULL DEFAULT 0 CHECK (reminders_enabled IN (0, 1));
ALTER TABLE settings ADD COLUMN reminder_days TEXT NOT NULL DEFAULT '[]';
ALTER TABLE settings ADD COLUMN reminder_time TEXT NOT NULL DEFAULT '18:00';
ALTER TABLE settings ADD COLUMN rest_alert INTEGER NOT NULL DEFAULT 0 CHECK (rest_alert IN (0, 1));
ALTER TABLE device_state ADD COLUMN notification_ids TEXT NOT NULL DEFAULT '{}';

CREATE TABLE set_row_v6 (
  id TEXT PRIMARY KEY,
  entry_id TEXT NOT NULL REFERENCES entry (id) ON DELETE CASCADE,
  position INTEGER NOT NULL CHECK (position >= 1),
  phase TEXT NOT NULL DEFAULT 'working' CHECK (phase IN ('warmup', 'working')),
  state TEXT NOT NULL CHECK (state IN ('pending', 'done', 'skipped')),
  target_reps INTEGER CHECK (target_reps IS NULL OR target_reps BETWEEN 1 AND 999),
  target_seconds INTEGER CHECK (target_seconds IS NULL OR target_seconds >= 1),
  target_load_tenths INTEGER CHECK (target_load_tenths IS NULL OR target_load_tenths BETWEEN 0 AND 9999),
  target_unit TEXT CHECK (target_unit IS NULL OR target_unit IN ('kg', 'lb')),
  target_rir_min INTEGER CHECK (target_rir_min IS NULL OR target_rir_min BETWEEN 0 AND 5),
  target_rir_max INTEGER CHECK (target_rir_max IS NULL OR target_rir_max BETWEEN 0 AND 5),
  actual_load_tenths INTEGER CHECK (actual_load_tenths IS NULL OR actual_load_tenths BETWEEN 0 AND 9999),
  actual_unit TEXT CHECK (actual_unit IS NULL OR actual_unit IN ('kg', 'lb')),
  actual_reps INTEGER CHECK (actual_reps IS NULL OR actual_reps BETWEEN 1 AND 999),
  actual_seconds INTEGER CHECK (actual_seconds IS NULL OR actual_seconds >= 1),
  actual_rir INTEGER CHECK (actual_rir IS NULL OR actual_rir BETWEEN 0 AND 5),
  completed_at INTEGER,
  CHECK (target_rir_min IS NULL OR target_rir_max IS NULL OR target_rir_min <= target_rir_max)
);
INSERT INTO set_row_v6 SELECT id, entry_id, position, phase, state, target_reps, target_seconds, target_load_tenths, target_unit,
  target_rir_min, target_rir_max, actual_load_tenths, actual_unit, actual_reps, actual_seconds, actual_rir, completed_at FROM set_row;
DROP TABLE set_row;
ALTER TABLE set_row_v6 RENAME TO set_row;
CREATE INDEX set_entry ON set_row (entry_id, position);
`;

// v7 — weekly plan: which routine is scheduled on each weekday (Expo numbering, 1 = Sunday).
// Stored as a JSON object {"2": "<routine id>", ...} and synced inside the settings record.
const V7 = `
ALTER TABLE settings ADD COLUMN schedule TEXT NOT NULL DEFAULT '{}';
`;

const MIGRATIONS: readonly string[] = [V1, V2, V3, V4, V5, V6, V7];

/** Runs pending migrations; `upTo` stops early (tests build older database states with it). */
export async function migrate(driver: SqlDriver, upTo: number = MIGRATIONS.length): Promise<void> {
  const row = await driver.get<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  for (let v = current; v < upTo; v++) {
    await driver.transaction(async (tx) => {
      await tx.exec(MIGRATIONS[v]);
      await tx.exec(`PRAGMA user_version = ${v + 1}`);
    });
  }
}
