# Research: Offline Workout Recording (P1)

Phase 0 output of `/speckit-plan`. Versions checked against the npm registry on 2026-11-30.
Each item resolves an open point of the Technical Context or a constitution rule.

## R1. App platform and versions

- **Decision:** Expo SDK 58 (`expo` 58.1.0) with React Native 0.88 and React 19.3, Expo Router
  58 with native tabs and native stack large titles, TypeScript in strict mode. Create the
  project with `create-expo-app` and add every Expo module with `npx expo install`, which pins
  versions compatible with SDK 58.
- **Rationale:** fixed by `SCOPE.md` and constitution "Technology and Security Constraints".
  SDK 58 is the current stable release; SDK 59 is only a canary.
- **Alternatives considered:** SDK 59 canary (unstable for a graded deadline); bare React Native
  (loses EAS Build and Expo Router, which the design assumes).
- **Found in T002:** SDK 58 pins `react` 19.3.0 while a transitive `react-dom` 19.3.1 peer wants
  19.3.1, so `npm install` fails with ERESOLVE. `apps/speckit/.npmrc` sets
  `legacy-peer-deps=true`; `npx expo install --check` reports all Expo packages compatible.

## R2. On-device storage and transactions

- **Decision:** `expo-sqlite` with WAL journaling and foreign keys on. Every mutation runs inside
  `withExclusiveTransactionAsync`, which writes the aggregate rows and one outbox row, then
  commits; the UI updates only after the promise resolves.
- **Rationale:** Constitution II and FR-012/FR-013 need atomic "record + pending change". An
  exclusive transaction prevents a concurrent read from seeing half a write.
- **Alternatives considered:** AsyncStorage or MMKV (no transactions, no queries for previous
  performance); WatermelonDB (adds its own sync model that conflicts with the
  `apply_mutation`/`pull_changes` contract in `CONTRACTS.md`).

## R3. Testable data layer with the same SQL

- **Decision:** the repository talks to a small `SqlDriver` port (`exec`, `all`, `get`, `run`,
  `transaction`). The app uses an `expo-sqlite` adapter; Vitest uses a `node:sqlite` adapter
  (built into Node 26). Schema and queries are shared strings, so tests run the device's SQL.
- **Rationale:** Constitution VI requires repository tests with the same SQL as the device.
- **Alternatives considered:** mocking the repository (does not test SQL); running tests on a
  simulator (slow and hard to automate in the time available).

## R4. Identifiers

- **Decision:** client-generated UUID v4 strings from `expo-crypto` `randomUUID()` for workouts,
  entries, sets, routines, routine items and outbox operations. Catalog exercises use a UUID v5
  derived from the Free Exercise DB `id` with a fixed namespace, so the same exercise has the same
  ID on every device.
- **Rationale:** `CONTRACTS.md` requires client-generated IDs for offline creation; stable catalog
  IDs keep history valid after re-seeding (TR-06 acceptance check).
- **Alternatives considered:** auto-increment integers (collide across devices in P2).

## R5. Pending changes and the device-only owner (clarification 2)

- **Decision:** every owned row has `owner_id`. In P1 it is the constant `device` and a `profile`
  row records `owner_kind = 'device'`. The `outbox` table stores one immutable JSON snapshot per
  mutation with `operation_id`, `aggregate_type`, `aggregate_id`, `base_revision` (0 in P1),
  `local_seq`, `schema_version`, `timezone` and `created_at`. P2 reassigns `device` to the first
  signed-in user in one transaction and uploads the outbox; later accounts get a new partition.
- **Rationale:** FR-013 and the clarified answer "always move into the first account". Writing
  snapshots now means P2 only adds an uploader.
- **Alternatives considered:** no outbox in P1 and a full snapshot upload in P2 (loses per-change
  ordering and idempotency that `CONTRACTS.md` relies on).

## R6. Exercise catalog

- **Decision:** a build script downloads `dist/exercises.json` at revision
  `f00c92c7dcf1216a928a52c3706c7ce8e2f71ed5`, verifies SHA-256
  `5bb747e3fc658f095a60dcbf6d53c96627acdcc6ffb6fffde86f7e26995d40bf`, and writes a compact JSON
  asset (ID, source ID, name, category, equipment, muscles, logging type, instructions). The app
  seeds it on first launch in one transaction and records the catalog version, so a later version
  upserts by ID.
- **Logging type rule:** `stretching` category or a name containing "plank", "hold", "wall sit"
  or "l-sit" → seconds; equipment `body only` or none → reps only; everything else → weight and reps. A short
  reviewed override list fixes known exceptions (for example weighted pull-ups stay reps only).
- **Result (T006, 2026-11-30):** 876 exercises, SHA-256 verified: 650 weight and reps, 102 reps
  only, 124 seconds (123 stretches and Plank). Reviewing every name-rule match during T006 found
  that "hang" matched Olympic lifts (Hang Clean, Hang Snatch) and "Push Up to Side Plank" is a
  repetition movement; "hang" was removed from the rule and the push-up added to the overrides.
- **Rationale:** Constitution I pins the source; FR-017 requires offline use; the catalog has no
  logging type field, so a deterministic, reviewable rule is needed for FW-03.
- **Alternatives considered:** downloading the catalog at first launch (breaks offline first run);
  bundling images (media provenance is reviewed separately per the training draft, and the form
  guide is P3).

## R7. Weight storage and units

- **Decision:** store weights as integer tenths of the entered unit (`load_tenths` 0–9999) plus
  `unit` (`kg` or `lb`). Convert with 2.20462 in floating point only when displaying or summing,
  and round displayed values to one decimal.
- **Rationale:** Constitution IV and FR-029: the entered value is kept exactly; limits apply in the
  entered unit (0–999.9).
- **Alternatives considered:** storing kilograms as REAL (loses what was entered in lb and
  introduces rounding drift).

## R8. Rest countdown

- **Decision:** one row in a `device_state` table holds `rest_set_id`, `deadline_at` (epoch ms)
  when running or `remaining_ms` when paused. The screen derives remaining time from the clock
  every second. Recording, undoing, finishing and discarding update it in the same transaction as
  the set change. No notifications or Live Activity in P1.
- **"Another working set remains" (decided in T057):** in a planned workout, rest starts only
  while a pending row is left anywhere in the workout. In an ad hoc workout the next set is not
  known in advance, so rest starts after every recorded set; the lifter can skip it. Deleting or
  undoing the set that started the countdown clears it.
- **Rationale:** TR-03 requires correct time across restarts and a single countdown; storing a
  deadline survives the app being killed. Device state is not synced (`CONTRACTS.md`).
- **Alternatives considered:** an in-memory timer (lost on kill); scheduling a local notification
  now (TR-13 belongs to P5).

## R9. Responsiveness and change propagation (UI-05)

- **Decision:** the repository emits scoped change events (`activeWorkout`, `finishedWorkouts`,
  `routines`, `settings`, `exercises`). Screens subscribe to the scopes they read and reload only
  when focused. The active workout screen updates the changed row from the mutation result
  instead of reloading the whole workout.
- **Rationale:** Constitution V and FR-033; the Part 2 One Shot 2 record showed whole-app reloads
  caused visible lag.
- **Alternatives considered:** a global store refreshed on every write (the cause of the earlier
  lag); a reactive ORM (extra dependency and its own sync assumptions).

## R10. Text size and accessibility (FW-29)

- **Decision:** a text-size setting (100, 125, 150, 175, 200 %) multiplies a compact iOS type
  scale (body 15 pt, secondary 13 pt). Layouts wrap instead of truncating; set rows switch to a
  two-line layout above 150 %. Every control has an accessibility label; touch targets are at
  least 44 pt.
- **Rationale:** FR-032, SC-006 and the UI-04 density check at 100 %.
- **Alternatives considered:** relying only on iOS Dynamic Type (cannot be set inside the app,
  and FW-29 requires an in-app setting that is remembered).

## R11. Visual style

- **Decision:** dark theme tokens (graphite canvas, charcoal surfaces, champagne accent),
  `expo-glass-effect` for primary actions when Liquid Glass is available and Reduce
  Transparency is off, solid buttons otherwise.
- **Rationale:** UI-01, UI-02 and Constitution V.
- **Alternatives considered:** a third-party UI kit (harder to match the round 2 look and density).

## R12. Testing and verification

- **Decision:** Vitest for domain rules (validation, prefill, units, summaries, rest) and for the
  repository on `node:sqlite` (transactions, outbox, resume, undo, snapshots). UI acceptance
  scenarios run by hand in a native build on the iPhone 17 Pro simulator, with screenshots saved
  under `docs/part3/evidence`.
- **Rationale:** Constitution VI; tasks must include test tasks for these layers.
- **Alternatives considered:** Detox or Maestro end-to-end suites (valuable, but setup time does
  not fit the December 4 deadline; listed as a gap).

## R13. Choosing an earlier workout date (added during T064)

- **Decision:** an in-app day stepper (‹ day ›) that starts at yesterday and cannot move past
  today, instead of the native date picker.
- **Rationale:** FR-011 only needs today or a past date. The native picker is an extra native
  module, which would need a new native build late in the slice; the stepper cannot select a future
  date at all, so the rule holds by construction, and the repository still rejects future dates.
- **Alternatives considered:** `@react-native-community/datetimepicker` (native rebuild; reconsider
  if lifters need to jump many weeks back).

## Open points

None block planning. Deferred from the spec: the undo window (at least 5 s, until the next
change) and 1–20 sets per routine exercise are kept as stated assumptions.
