# Feature Specification: Goals, Export, Bodyweight, Reminders and Warm-ups

**Feature Branch**: `speckit/24-spec-p5`

**Created**: 2026-12-01

**Status**: Draft

**Input**: User description: "P5 slice from the constitution: lift goals, data export,
bodyweight, workout reminders and the rest-end alert, plus warm-up sets." Full prompt:
`docs/part3/prompts/24-spec-p5.md`.

## Clarifications

### Session 2026-12-01

The owner asked for the recommended answer to every question.

- Q: The constitution lists P5 as "goals, export, bodyweight, reminders and Live Activity". TR-04
  (warm-ups) and TR-05 (mobility) were not assigned to any slice. Where do they go? → A: Warm-up
  sets (TR-04) are added here, because they change what counts as a working set and P4 already
  filters on that. The separate mobility and stretching block (TR-05) is **deferred** and
  reported as a gap: it needs its own suggestion content and timer UI, and nothing else depends
  on it.
- Q: The Live Activity (TR-13) needs a native widget extension. Build it? → A: **Deferred** and
  reported as a gap. P5 delivers the other half of TR-13: a rest-end local notification with
  permission, replaced or cancelled whenever the countdown changes. The countdown itself already
  survives locking and force-quit (P1).
- Q: How are files shared? → A: Write UTF-8 CSV files to the app's cache folder and open the iOS
  share sheet. Nothing leaves the phone unless the lifter picks a destination.
- Q: Which records sync? → A: Following CONTRACTS sync step 3: goals and bodyweight readings
  become sync record types. The bodyweight target and reminder preferences ride in the settings
  record. Scheduled notification ids stay on the device.
- Q: Reminder messages? → A: Five short original messages, rotated by weekday, with no
  medical or coaching claims.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Lift goals (Priority: P1)

Set a goal for a weighted exercise: target load and unit, minimum reps, and an optional deadline.
The goal shows the best qualifying set, progress toward the target, and a link to the workout
that achieved it. (TR-09)

**Independent Test**: For a bench goal of 225 lb × 5, a 230 lb × 3 set does not meet it, and a
102.1 kg × 5 working set does (225.09 lb). The link opens that workout. Deleting that set
recalculates the goal.

**Acceptance Scenarios**:

1. **Given** no qualifying set, **When** the goal is shown, **Then** it shows the best set with
   at least the minimum reps and the percentage of the target load.
2. **Given** a deadline in the past and the goal not met, **When** shown, **Then** it says the
   deadline passed and keeps tracking.

---

### User Story 2 - Bodyweight (Priority: P2)

Log bodyweight readings (date, positive weight, kg or lb). Edit and delete readings, view a trend
chart in the display unit, and set an optional target weight and date. The app never asks for
bodyweight. (TR-11)

**Independent Test**: Log 80 kg and 177 lb on two dates. With display lb, the chart shows
176.4 and 177 while the readings keep their original units. Editing one changes the chart.

---

### User Story 3 - Export my data (Priority: P3)

Profile → Export my data. Choose a period (last 30 days by default, a custom range, or all
time) and files: workout sets, monthly reports, and optionally bodyweight. The files are UTF-8
CSV, shared through the system share sheet. It works offline. (TR-10)

**Independent Test**: Export the last 30 days with sets and reports. One done set appears once,
with its original unit, plan targets and actual values in separate columns. Bodyweight is absent
unless selected. Cancelling the share sheet sends nothing.

---

### User Story 4 - Reminders and rest-end alert (Priority: P4)

Opt-in workout reminders on chosen weekdays at a local time, with a master switch. Tapping a
reminder opens Train. Finishing a workout on a reminder day cancels that day's outstanding
reminder. Separately, an opt-in rest-end alert fires when the rest countdown ends, and is
replaced or cancelled when rest is paused, extended, skipped or cleared. Denied permission never
blocks logging. (TR-12, TR-13 notification part)

**Independent Test**: Enable Monday and Thursday at 18:00. Two weekly requests exist. Change to
Tuesday: the old requests are replaced. Finish a workout on a Tuesday and that day's request is
cancelled and rescheduled for the next week. Start a 90 s rest with the alert on: one request
exists. Add 30 s: it is replaced. Skip: none remain.

---

### User Story 5 - Warm-up sets (Priority: P5)

In a workout, add warm-up sets to any entry. They are labelled "Warm-up", can be completed or
skipped like working sets, don't start the rest timer, and add zero to working sets, volume,
graphs, the muscle map, reports and goals. The summary counts them separately. (TR-04)

**Independent Test**: Add two warm-up sets and three working sets of bench. Complete them all.
The summary says "3 working sets · 2 warm-up sets". Progress and the muscle map count only the 3.

### Edge Cases

- A goal for an exercise later archived keeps working. A goal in kg with sets in lb compares
  unrounded values.
- A bodyweight reading in the future is refused. A second reading on the same date is allowed
  and both are shown.
- An export with no data still produces files with headers and a note row.
- A reminder time change while permission is denied stores the preference and schedules
  nothing; the screen explains why.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-501**: The lifter MUST be able to create, edit and delete goals for weighted exercises,
  with target load (0.1 precision) and unit, minimum reps (1–999) and an optional deadline
  (TR-09).
- **FR-502**: A goal MUST show the best done working set with reps ≥ the minimum, compared in
  unrounded kg. It shows met / not met, percent of target, and a link to the workout. It
  recalculates after corrections and sync (TR-09, CONTRACTS reports).
- **FR-503**: The lifter MUST be able to add, edit and delete bodyweight readings (date not in
  the future, weight 0.1–999.9 in kg or lb) and see a trend chart and table in the display unit
  (TR-11).
- **FR-504**: The lifter MAY set a target bodyweight and date. The chart draws the target. All of
  it is optional (TR-11).
- **FR-505**: Goals and bodyweight readings MUST sync as new record types. The bodyweight target
  and reminder preferences MUST sync inside settings (CONTRACTS sync 3).
- **FR-506**: Export MUST offer: last 30 days (default), a custom range or all time; workout
  sets, monthly reports and bodyweight (bodyweight off by default) (TR-10).
- **FR-507**: `sets.csv` MUST have one row per set with workout id and date, exercise id and
  name, position, phase, state, target reps, seconds, load and unit, target RIR, actual load and
  unit as entered, actual reps, seconds and RIR. `monthly.csv` has one row per month. CSV is
  RFC 4180 with a UTF-8 BOM (TR-10).
- **FR-508**: Export MUST work offline and use the system share sheet. Cancelling sends nothing
  (TR-10).
- **FR-509**: Reminders MUST be opt-in, with a master switch, weekdays and a local time. Weekly
  requests are replaced on every change. A tap opens Train. Finishing a workout on a reminder
  day cancels that day's request (TR-12).
- **FR-510**: An opt-in rest-end alert MUST be scheduled for the current countdown and replaced or
  cancelled on pause, extend, skip, undo, finish and discard (TR-13).
- **FR-511**: Denied notification permission MUST leave everything else usable and MUST be
  explained in Profile (TR-12).
- **FR-512**: Entries MUST accept warm-up sets, labelled and stored with phase `warmup`, which
  never start rest and are excluded from every working-set calculation (TR-04, P4 assumption).
- **FR-513**: All P5 screens MUST work at 200 % text with 44 pt targets (FW-29).

### Key Entities

- **Goal**: `{ id, exerciseId, targetLoadTenths, targetUnit, minReps, deadline?, revision }`.
- **Bodyweight reading**: `{ id, date, loadTenths, unit, revision }`.
- **Settings additions**: `bodyweightTarget { loadTenths, unit, date? } | null`,
  `reminders { enabled, weekdays[], time "HH:MM" }`, `restAlert boolean`.
- **Device-only**: scheduled notification ids per weekday and for rest.

## Success Criteria *(mandatory)*

- **SC-501**: Goal evaluation matches TR-09's example exactly (230 lb × 3 fails, 102.1 kg × 5
  meets 225 lb × 5).
- **SC-502**: Bodyweight in both units converts for display from unrounded values; originals
  are kept.
- **SC-503**: An exported set appears exactly once with original units and separate target and
  actual columns; files parse in a CSV parser.
- **SC-504**: Reminder and rest-alert requests are replaced, not duplicated, on every change.
- **SC-505**: Warm-up sets add zero to every working-set view.

## Assumptions

- Mobility and stretching blocks (TR-05) and the Live Activity (TR-13) are deferred gaps,
  reported in the report's gaps section.
- Bodyweight is not used in any volume calculation (the design doesn't ask for bodyweight-load
  volume).
