# Feature Specification: Offline Workout Recording

**Feature Branch**: `speckit/04-spec-p1`

**Created**: 2026-11-30

**Status**: Draft

**Input**: User description: "P1 slice from the constitution: a lifter records a workout on their phone with no connection, either ad hoc or from a planned routine, and never loses a confirmed set." Full prompt: `docs/part3/prompts/03-spec-p1-workout-recording.md`.

## Clarifications

### Session 2026-11-30

- Q: When a lifter starts a planned routine, what should each pending set row show pre-filled in its editable actual fields? → A: The routine's target; where the target has no load, the load from the last completed working set of that exercise.
- Q: When accounts arrive in P2 and the lifter signs in for the first time, what happens to workouts already saved on the phone? → A: Everything saved without an account moves into the first account that signs in on this device, without asking; accounts that sign in later start with only their own data.
- Q: If a lifter leaves a workout unfinished and reopens the app much later, what happens? → A: Always offer Resume, Finish now or Discard, however old it is; the workout keeps the date it started on.
- Q: What default rest time does the countdown use when a routine exercise does not set one, and for ad hoc workouts? → A: 120 seconds, changeable in settings.
- Q: Which range of values does RIR (reps in reserve) accept, for targets and recorded sets? → A: Whole numbers 0–5.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Log an ad hoc workout without a connection (Priority: P1)

A lifter opens the app in a gym with no signal, starts an empty workout, adds exercises in the
order they train, and records each set on its row: weight and reps for a barbell lift, reps only
for push-ups, seconds for a plank. Each row is prefilled with a suggestion, and one check-mark
records it. While logging, the lifter sees what they did last time for that exercise. They fix
a mistyped set, delete a wrong one (and undo it), and finish to see a short summary. If the
phone locks, another app takes over, or the app is force-closed, reopening it offers to resume
the workout with every confirmed set intact, or to discard it.
(FW-01, FW-02, FW-03, FW-04, FW-05, FW-06, FW-07, FW-11, FW-31, BL-06)

**Why this priority**: recording sets reliably is the product. Every other slice reads these
records, so nothing else is useful until this works offline and survives interruptions.

**Independent Test**: with the device in airplane mode and no account, start an empty
workout, add Barbell Bench Press, Push-ups and Plank, record two sets of each, force-close the
app, reopen, resume, delete and undo one set, then finish and read the summary.

**Acceptance Scenarios**:

1. **Given** no unfinished workout, **When** the lifter starts an empty workout, **Then** it is
   dated today, has no exercises, and offers "Add exercise".
2. **Given** an empty workout, **When** the lifter types "bench" in exercise search, **Then**
   exercises containing "bench" anywhere in the name appear regardless of case, and with an empty
   search the 10 most recently used exercises appear first.
3. **Given** Barbell Bench Press was last done on Nov 26 with 3 × 8 at 60 kg, **When** it is
   added, **Then** the entry shows "Last time · Nov 26: 60 kg × 8, 60 kg × 8, 60 kg × 8" and the
   first set row is prefilled with 60 kg and 8 reps.
4. **Given** a prefilled row, **When** the lifter changes reps to 7 and taps the check-mark,
   **Then** the set is recorded as 60 kg × 7, the row shows as done, and a new row appears
   prefilled from it.
5. **Given** a reps-only exercise (Push-ups), **When** its row is shown, **Then** it asks only
   for reps; a timed exercise (Plank) asks only for whole seconds.
6. **Given** a row with weight 1000, reps 0 or seconds 0, **When** the lifter taps the
   check-mark, **Then** nothing is recorded and the field explains the allowed range.
7. **Given** a recorded set, **When** the lifter edits its reps, **Then** the same validation
   applies and the corrected value is saved.
8. **Given** a recorded set, **When** the lifter deletes it and confirms, **Then** it disappears,
   set numbers close the gap, and an Undo action restores it in place.
9. **Given** a workout with recorded sets, **When** the app is force-closed and reopened,
   **Then** the lifter is offered Resume, Finish now or Discard, and Resume shows every confirmed
   set.
10. **Given** an unfinished workout, **When** the lifter chooses Discard and confirms, **Then**
    the workout and its sets are removed.
11. **Given** a workout with at least one recorded set, **When** the lifter finishes, **Then**
    the summary shows date, duration, exercises, set counts and total weighted volume; entries
    without sets are dropped and the summary says so.
12. **Given** a workout with no recorded set, **When** the lifter tries to finish, **Then**
    finishing is refused and Discard is offered instead.

---

### User Story 2 - Train from a planned routine (Priority: P2)

A lifter plans routines at home: ordered exercises, each with a number of sets, a rep or time
target, an optional load and unit, an optional target RIR range and an optional rest time.
At the gym they start a routine; every planned set appears as a pending row showing its target
next to editable actual values. They mark sets done, skip one, add an extra set, and finish.
Pending rows are kept as skipped after a confirmation, and the summary compares planned and
completed sets. They can also edit, reorder and delete routines.
(TR-01, TR-02, FW-26, FW-27, FW-28)

**Why this priority**: most sessions follow a plan; this is the main workflow for experienced
lifters, but it builds on the set recording from Story 1.

**Independent Test**: create a routine "Upper A" with Bench Press 4 × 12 at 60 kg, RIR 1–3,
rest 120 s; start it; record 11 reps with RIR 2 on row 1; skip row 4; finish and confirm.

**Acceptance Scenarios**:

1. **Given** the routine editor, **When** the lifter saves Bench Press with 4 sets of 12 reps,
   60 kg, target RIR 1–3 and rest 120 s, **Then** the routine lists it with those targets.
2. **Given** a target RIR range of 3–1 or a set count of 0, **When** saving, **Then** the
   routine is not saved and the invalid field is explained.
3. **Given** two routines, **When** the lifter names a new one "upper a" while "Upper A" exists,
   **Then** the name is rejected as a duplicate.
4. **Given** "Upper A", **When** the lifter starts it, **Then** the workout has Bench Press with
   four pending rows, each showing "Target 60 kg × 12 · RIR 1–3" and prefilled actual values.
5. **Given** row 1 pending, **When** the lifter enters 11 reps and actual RIR 2 and taps the
   check-mark, **Then** row 1 is done with 11 reps and the target still reads 12.
6. **Given** a done row, **When** the lifter undoes it, **Then** it returns to pending with its
   values still editable.
7. **Given** a pending row, **When** the lifter skips it, **Then** it shows as skipped and
   contributes nothing to totals.
8. **Given** a planned workout, **When** the lifter adds an extra set or an exercise that was not
   planned, **Then** it records like an ad hoc set.
9. **Given** one done working set and three pending rows, **When** the lifter finishes, **Then**
   a confirmation says "3 planned sets will be saved as skipped", and after confirming the
   summary shows "1 of 4 planned sets completed".
10. **Given** a planned workout with no completed working set, **When** the lifter finishes,
    **Then** finishing is refused and Discard is offered.
11. **Given** a workout started from "Upper A", **When** the routine is later edited or deleted,
    **Then** the started and finished workouts keep their original targets.
12. **Given** a routine, **When** the lifter deletes it, **Then** the confirmation names it, and
    after confirming it is gone while workouts started from it remain.

---

### User Story 3 - Rest between sets (Priority: P3)

After the lifter checks off a working set and another working set remains, a rest countdown
starts automatically, using the exercise's rest time from the routine or the default rest time (120 s).
The lifter can pause, resume, add 30 seconds or skip it. Only one countdown runs at a time,
and it keeps its correct remaining time if the app is closed and reopened.
(TR-03; the Lock Screen countdown is TR-13 in P5)

**Why this priority**: valuable for pacing, but logging works without it.

**Independent Test**: in a planned workout with rest 90 s, complete set 1, wait 10 s, close
and reopen the app, check the countdown shows about 80 s, pause, add 30 s, resume, then
complete set 2 and check the countdown restarted.

**Acceptance Scenarios**:

1. **Given** another working set remains, **When** the lifter checks off a working set,
   **Then** a countdown starts from that exercise's rest time.
2. **Given** the last working set of the workout, **When** it is checked off, **Then** no
   countdown starts.
3. **Given** a running countdown, **When** another working set is checked off, **Then** the old
   countdown is replaced, so only one runs.
4. **Given** a running countdown, **When** the lifter pauses, adds 30 s, resumes or skips,
   **Then** the remaining time changes accordingly.
5. **Given** a running countdown, **When** the app is closed for 10 s and reopened, **Then** the
   remaining time is 10 s shorter.
6. **Given** a countdown started by a set, **When** that set is undone, or the workout is finished
   or discarded, **Then** the countdown is cleared.
7. **Given** a routine exercise with automatic rest turned off, **When** its set is checked off,
   **Then** no countdown starts.

---

### User Story 4 - Reuse a session and catch up on a missed one (Priority: P4)

After finishing, the lifter saves the workout as a routine, reviewing its exercise order and
targets first, and chooses whether the actual loads become the new targets. Separately, a
lifter who trained without the phone logs that workout on an earlier date.
(FW-25, FW-08)

**Why this priority**: convenience on top of Stories 1 and 2.

**Independent Test**: finish a workout, save it as "Home Day" with "use results as targets" on,
then start it and see those targets; log a workout dated three days ago.

**Acceptance Scenarios**:

1. **Given** a finished workout, **When** the lifter saves it as a routine named "Home Day",
   **Then** the routine has the exercises in the order performed and the same number of sets.
2. **Given** "use results as targets" is off, **When** saved, **Then** the routine has rep or
   time targets but no loads; when it is on, the completed loads become targets.
3. **Given** a name that is empty, longer than 60 characters, or already used ignoring case,
   **When** saving, **Then** it is rejected with an explanation.
4. **Given** the start screen, **When** the lifter chooses "Log an earlier workout", **Then**
   they can pick today or a past date, and future dates cannot be chosen.
5. **Given** a workout logged for Nov 27, **When** it is finished, **Then** it is stored with
   that calendar date and later views place it on Nov 27; its duration reads "Not recorded".

---

### User Story 5 - Units and readable text (Priority: P5)

On first launch the lifter chooses kg or lb. Each weight shows its equivalent in the other unit,
for example "60 kg (132.3 lb)", unless they turn that off. On a set row they can switch the unit
for that entry, choosing whether to convert the number or keep it. They can enlarge text up to
200 % and still use every screen.
(FW-10, FW-30, FW-31, FW-29)

**Why this priority**: needed for comfort and correctness, but the default unit already lets
Story 1 work.

**Independent Test**: choose kg, record 60 kg, switch the preference to lb and see
"132.3 lb (60 kg)" with the stored set unchanged; switch a row to lb and choose Convert; set
text to 200 % and complete Story 1's flow.

**Acceptance Scenarios**:

1. **Given** first launch, **When** the app opens, **Then** it asks kg or lb before the first
   workout, and the choice can be changed later in settings.
2. **Given** a set recorded as 60 kg, **When** the preference changes to lb, **Then** it is
   displayed as 132.3 lb and its stored value and unit stay 60 kg.
3. **Given** "show equivalent" is on, **When** a weighted row or previous performance is shown,
   **Then** it reads "60 kg (132.3 lb)"; when off, only the primary unit shows.
4. **Given** a row with 60 in kg, **When** the lifter switches the row to lb, **Then** they
   choose Convert (132.3 lb) or Keep (60 lb); the number is never relabelled silently.
5. **Given** an entry in lb, **When** a weight above 999.9 lb is entered, **Then** it is
   rejected; limits apply in the entered unit.
6. **Given** text size 200 %, **When** the lifter completes Story 1, **Then** every control and
   value is reachable and nothing is cut off.

---

### Edge Cases

- Starting a workout while another is unfinished: the app offers Resume, Finish now or Discard
  first; only one workout can be in progress.
- A workout started yesterday is reopened today: it is offered as unfinished and stays dated
  yesterday; Finish now records its duration up to the last recorded set, not up to today.
- The device runs out of storage or a save fails: the set is not shown as done, an error says it
  was not saved, and the typed values stay on the row for retry.
- The device timezone changes between sessions: saved workout dates do not move.
- An exercise has no previous record: the entry shows "No previous record" and the first row
  starts empty.
- The previous set was in lb and the entry is in kg: the suggested load is converted and the
  source value is kept.
- A planned routine's exercise target is time-based (Plank 3 × 45 s): rows ask for seconds and
  show the time target.
- An explicit 0 kg load or RIR 0 is recorded as a value, not treated as empty.
- The lifter deletes the last recorded set of an ad hoc workout: allowed during the workout, but
  finishing then requires a new set or Discard.
- A routine is deleted while a workout started from it is in progress: the workout continues
  with its snapshot.
- Rest countdown reaches zero while the app is closed: on reopen it shows as finished, not as a
  negative number.

## Requirements *(mandatory)*

### Functional Requirements

**Workouts and sets**

- **FR-001**: The system MUST let the lifter start an empty workout dated today and add exercises
  in any order (FW-01).
- **FR-002**: The system MUST allow at most one unfinished workout per profile; starting another
  requires resuming or discarding the existing one.
- **FR-003**: Each set row MUST show editable actual values and a single control that records the
  set; recording MUST NOT open a separate form (BL-06, TR-02).
- **FR-004**: The fields of a set MUST match the exercise's logging type: weight and reps,
  reps only, or whole seconds (FW-03).
- **FR-005**: The system MUST validate weight 0–999.9 in the entered unit, reps 1–999 whole
  numbers, seconds at least 1 whole number, and optional actual RIR 0–5 whole numbers; invalid
  values MUST NOT be recorded (FW-02, CONTRACTS domain validation).
- **FR-006**: A new ad hoc row MUST be prefilled from the previous set in the entry, or else from
  the latest completed working set of that exercise. A planned row MUST be prefilled from its
  target (reps or seconds, load and unit); a target without a load takes the load from the latest
  completed working set of that exercise. Prefills are suggestions until recorded (FW-02, TR-02).
- **FR-007**: The entry MUST show the most recent previous performance of that exercise (date
  and sets) from the lifter's own finished workouts, or "No previous record" (FW-04).
- **FR-008**: The lifter MUST be able to edit a recorded set with the same validation, and to
  delete a set or an entry after confirmation with an immediate Undo that restores it; set numbers
  MUST renumber after deletion (FW-05).
- **FR-009**: Finishing an ad hoc workout MUST require at least one recorded set; entries without
  sets are dropped and the lifter is told (FW-01, FW-06).
- **FR-010**: Finishing MUST show a summary with date, duration, exercises, completed set counts,
  and total weighted volume (load × reps), with reps-only and timed work reported separately
  (FW-06).
- **FR-011**: The lifter MUST be able to log a workout on today or an earlier date; future dates
  MUST NOT be selectable; such a workout records no duration (FW-08).

**Durability and resume**

- **FR-012**: A set MUST be shown as recorded only after it is durably saved on the device; a
  failed save MUST leave the values on the row and explain the failure (Constitution II).
- **FR-013**: Every confirmed change MUST also be kept as a pending change ready to upload later,
  even though this slice has no account or upload (Constitution II, prepares P2). Records made
  without an account MUST be storable so that the first account to sign in on the device can
  take ownership of all of them and upload their pending changes; later accounts never receive
  them.
- **FR-014**: After the app is closed, killed or the phone restarts, reopening MUST offer Resume,
  Finish now or Discard for an unfinished workout, however long ago it started; Resume MUST show
  every confirmed set, and the workout keeps its original date. Never finish or discard
  automatically (FW-07). Finish now follows FR-009 and FR-024, and its duration ends at the last
  recorded set.
- **FR-015**: Discarding an unfinished workout MUST require confirmation and remove it.
- **FR-016**: The app MUST label the save state of the current workout as "Saved on this device"
  (Constitution II; other states appear when sync arrives in P2).

**Exercises**

- **FR-017**: The app MUST ship with the pinned exercise catalog and work fully without a
  connection (Constitution I).
- **FR-018**: Exercise search MUST match any part of the name, ignore case, update as the lifter
  types, filter optionally by muscle, and show up to 10 recently used exercises first when the
  search is empty (FW-11).

**Routines**

- **FR-019**: The lifter MUST be able to create, edit, reorder and delete routines with a name of
  1–60 characters unique ignoring case and spaces, and ordered exercises (FW-27, FW-28).
- **FR-020**: Each routine exercise MUST have a set count of 1–20, a rep target (1–999) or time
  target (seconds ≥ 1) matching its type, and optionally a load with unit, a target RIR range
  (min ≤ max, whole numbers 0–5) and a rest time or "no automatic rest" (TR-01).
- **FR-021**: Starting a routine MUST create one pending row per planned set showing its target
  separately from actual values; the workout keeps a snapshot, so later routine edits or deletion
  do not change it (TR-01, FW-26).
- **FR-022**: Each planned row MUST be pending, done or skipped; done can be undone back to
  pending; skipped rows contribute nothing to totals (TR-02).
- **FR-023**: The lifter MUST be able to add extra sets and unplanned exercises to a planned
  workout (TR-02).
- **FR-024**: Finishing a planned workout MUST require at least one completed working set and a
  confirmation stating how many pending rows will be saved as skipped; the summary MUST show
  planned versus completed counts (TR-02).
- **FR-025**: The lifter MUST be able to save a finished workout as a routine, review its order
  and targets, and choose whether completed loads become targets (FW-25).

**Rest**

- **FR-026**: After a working set is recorded and another working set remains, a rest countdown
  MUST start from the exercise's rest time or the default rest time, unless automatic rest is off
  for that exercise (TR-03). The default is 120 seconds and the lifter can change it in settings
  (15–600 seconds).
- **FR-027**: Only one countdown MUST exist; it supports pause, resume, add 30 s and skip, keeps
  correct time across app restarts, and is cleared when its set is undone or the workout is
  finished or discarded (TR-03).

**Units and display**

- **FR-028**: The lifter MUST choose kg or lb before the first workout and can change it in
  settings; changing it converts what is displayed and never changes stored values (FW-10).
- **FR-029**: Weights MUST be stored as entered with their unit; conversion uses
  1 kg = 2.20462 lb, totals use unrounded values, and display rounds to one decimal
  (Constitution IV).
- **FR-030**: Weighted rows and previous performance MUST show the equivalent in the other unit
  when the setting is on (FW-30).
- **FR-031**: A set row MUST offer a unit switch defaulting to the preferred unit; switching an
  entered number MUST ask Convert or Keep (FW-31).
- **FR-032**: Every screen in this slice MUST remain usable at 200 % text, with screen-reader
  labels and 44-point touch targets (FW-29, Constitution V).
- **FR-033**: Recording a set MUST update its row immediately without reloading unrelated screens
  (UI-05).

### Key Entities *(include if feature involves data)*

- **Exercise**: a catalog movement with a stable ID, name, logging type (weight and reps, reps
  only, seconds), equipment, category and primary/secondary muscles.
- **Workout**: one session with a calendar date, optional start and finish times, state
  (in progress, finished), an optional source routine name, and ordered entries.
- **Entry**: one exercise within a workout, its order, unit for weights, rest rule and its sets.
- **Set**: a row with a stable ID, phase (working), state (pending, done, skipped), optional
  target (reps or seconds, load and unit, RIR range) and actual result (load and unit, reps or
  seconds, optional RIR).
- **Routine**: a named, ordered plan of exercises with set counts, targets and rest rules.
- **Rest countdown**: the single device timer with its deadline or paused remaining time and the
  set that started it.
- **Settings**: preferred unit, show-equivalent flag, text size, default rest time.
- **Pending change**: a record of each confirmed change kept for a later upload (used by P2).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: With airplane mode on and no account, a tester completes Story 1's independent test
  end to end on the first attempt.
- **SC-002**: In a force-close test after each of 20 recorded sets, 20 of 20 sets are present on
  reopen, and none of the 3 deliberately failed saves appears as recorded.
- **SC-003**: Recording a prefilled set that needs no change takes one tap, and the row shows as
  done in under half a second on an iPhone 17 Pro simulator with 30 finished workouts stored.
- **SC-004**: A first-time user can start an ad hoc workout, add an exercise, record three sets
  and finish in under 3 minutes without help.
- **SC-005**: At 100 % text on an iPhone 17 Pro, an active workout shows at least two complete
  set rows per exercise without scrolling inside the card (UI-04).
- **SC-006**: At 200 % text, all Story 1 and Story 2 actions remain reachable and no value is cut
  off.
- **SC-007**: For the conversion examples in User Story 5, displayed values match to one decimal
  and stored values are unchanged after switching units back and forth five times.

## Assumptions

- This slice runs on one device with a local profile and no account; accounts and upload come in
  P2, which will use the pending changes from FR-013. Handing the local profile to the first
  account is not a merge between accounts (Constitution II), because the local profile belongs
  to no account.
- The "add time" step is 30 seconds and the settable default rest range is 15–600 seconds;
  neither is fixed by the design.
- The set count per routine exercise is limited to 1–20 to keep routines readable; the design
  does not set a limit.
- Custom exercises, archiving and changing a used exercise's type belong to P3. In P1 every
  exercise comes from the catalog, whose logging types are fixed.
- Warm-up and mobility blocks (TR-04, TR-05) are not in this slice. Constitution VII's slice list
  does not place them; the team must assign them to a slice before planning P3.
- Undo after deletion is available until the lifter makes another change to the workout or
  leaves the workout screen. There is no fixed time limit.
- The Lock Screen rest countdown and rest-end notification (TR-13) are P5.
