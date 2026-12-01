# Feature Specification: History, Corrections and Exercise Library

**Feature Branch**: `speckit/20-spec-p3`

**Created**: 2026-12-01

**Status**: Draft

**Input**: User description: "P3 slice from the constitution: a lifter browses and corrects
their history, follows one lift across sessions, adds their own exercises, and learns how to
perform any exercise." Full prompt: `docs/part3/prompts/20-spec-p3-history-library.md`.

## Clarifications

### Session 2026-12-01

The owner asked for the recommended answer to every question.

- Q: What can be edited in a finished workout? → A: Set values (with FW-02/FW-03 validation),
  adding and removing sets and exercises, and the date (never in the future). Removing the last
  done set is refused with an offer to delete the workout (CONTRACTS storage rules).
- Q: How are history pages loaded? → A: 30 workouts per page, ordered by date then id,
  loading more on scroll (CONTRACTS: paginate with `(workoutDate, id)`).
- Q: Where do form photos come from? → A: The two start and end photos of the pinned Free
  Exercise DB revision, loaded on demand from the revision's raw URL and cached by the image
  loader. Text steps and the muscle figure work offline. Without a connection the photo area
  says "Photos need a connection; the steps below work offline".
- Q: Which body figure? → A: An anatomical front and back figure from the MIT-licensed
  `react-native-body-highlighter` package, with a male/female choice stored in settings
  (TR-07A). The same component serves the P4 muscle map.
- Q: Do custom exercises sync? → A: Yes, as a new record type, `exercise`, uploaded before
  workouts and routines that use them (CONTRACTS sync step 3).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See and open my finished workouts (Priority: P1)

The History tab lists finished workouts, newest first. Each row shows the date, up to three
exercise names ("and N more") and the set count. Opening a row shows every exercise and set as
recorded, the duration if recorded, and the total volume. (FW-14, FW-15)

**Independent Test**: with three finished workouts, open History. Three rows show in date
order. Open one and see its sets in the preferred unit, its duration and its volume.

**Acceptance Scenarios**:

1. **Given** no finished workouts, **When** History opens, **Then** it explains how to log the
   first one.
2. **Given** 45 finished workouts, **When** History opens, **Then** 30 show. Scrolling to the
   end loads the rest without duplicates or gaps, including workouts on the same date.
3. **Given** a workout with five exercises, **When** its row shows, **Then** it reads "Bench,
   Squat, Row and 2 more · 14 sets".
4. **Given** a workout recorded in kg and the preference set to lb, **When** it opens, **Then**
   sets show in lb with the kg equivalent (P1 FR-030).

---

### User Story 2 - Narrow my history (Priority: P2)

Filter history by a date range, by one exercise, or both, and clear the filters. (FW-19)

**Independent Test**: filter to bench press in November. Only matching workouts show, and
clearing the filters restores the full list.

**Acceptance Scenarios**:

1. **Given** filters that match nothing, **When** applied, **Then** a message says nothing
   matches and offers to clear them.
2. **Given** an exercise filter, **When** a workout has that exercise, **Then** the row is
   shown even if the exercise is not among the first three names.

---

### User Story 3 - Correct or delete a finished workout (Priority: P3)

Edit a finished workout's sets, entries and date, or delete it after a confirmation that names
the date and set count. History, previous performance and summaries update immediately, and
the change syncs. (FW-17, FW-18)

**Independent Test**: change set 2 of a past workout from 8 to 10 reps. "Last time" now shows
10. Delete another workout: it disappears from History and from "Last time".

**Acceptance Scenarios**:

1. **Given** a finished workout, **When** a set is edited to 0 reps, **Then** the edit is refused
   inline (FW-02).
2. **Given** a finished workout with one done set, **When** that set is deleted, **Then** the app
   refuses and offers "Delete workout" instead.
3. **Given** a date change to tomorrow, **When** saved, **Then** it is refused.
4. **Given** a delete confirmation, **When** confirmed, **Then** the workout is gone everywhere.
   With an account, a tombstone uploads (P2).

---

### User Story 4 - Follow one exercise (Priority: P4)

Open an exercise's history: every session, newest first, with its sets. It is reachable from
the library and from a workout entry. Archived exercises still open. (FW-16)

**Independent Test**: from Library → Bench Press → History, see each session's date and sets,
newest first.

---

### User Story 5 - My own exercises (Priority: P5)

Create a custom exercise with a name, a logging type and optional muscles. Rename it (the new
name shows in old workouts) or archive it (hidden from search, history kept, can be restored).
The type is locked once a set uses it. Names are unique against the catalog and the lifter's
own exercises, ignoring case and spaces. (FW-12, FW-13, TR-06)

**Independent Test**: create "Ring Dips" (reps only, chest and triceps), log a set, rename it to
"Ring Dip". The old workout shows "Ring Dip". Archive it: search no longer finds it, history
still shows it. Restore it.

**Acceptance Scenarios**:

1. **Given** the name "bench press - medium grip" (a catalog name), **When** saved, **Then** it is
   refused as a duplicate.
2. **Given** a custom exercise with a recorded set, **When** the type is changed, **Then** the
   control is disabled and explains why.

---

### User Story 6 - Learn how to perform an exercise (Priority: P6)

Every exercise has a "How to perform" view with these parts:
- the catalog's start and end photos, alternating as a demonstration, when available;
- numbered text steps;
- its primary and secondary muscles highlighted on a front and back body figure, with a
  male/female choice.

It is reachable from the library, the exercise picker and the exercise menu during a workout.
(TR-06A, TR-07A figure)

**Independent Test**: open Bench Press → How to perform. Two photos alternate, five numbered
steps show, and the chest is highlighted strongly with the shoulders and triceps lighter.
Switch to female and the figure changes. In airplane mode the steps and figure still show, and
the photo area explains it needs a connection.

### Edge Cases

- A workout edited on another phone while being edited here: P2 conflict rules apply.
- Archiving an exercise used by a routine: the routine still lists it, marked "archived". New
  workouts from that routine skip it, with a note.
- A custom exercise synced from another phone arrives before the workout that uses it (upload
  order, CONTRACTS step 3).
- A catalog exercise without photos: the photo area is hidden and the steps and figure remain.
- A catalog exercise without instructions: "No written steps for this exercise yet".

## Requirements *(mandatory)*

### Functional Requirements

**History**

- **FR-301**: The app MUST list finished workouts newest first, paged 30 at a time by
  `(workoutDate desc, id desc)`. Rows show the date, up to three exercise names plus
  "and N more", and the done-set count (FW-14).
- **FR-302**: A workout detail MUST show the exercises in order, the sets in the preferred unit
  with equivalents, the date, the duration when recorded, and the total weighted volume, with
  reps-only and timed totals separate (FW-15).
- **FR-303**: History MUST filter by an inclusive date range and by one exercise, combinable and
  clearable. No matches shows a message (FW-19).

**Corrections**

- **FR-304**: A finished workout MUST be editable: set values (FW-02/FW-03 limits), adding and
  removing done sets and entries, and the date (not in the future) (FW-17).
- **FR-305**: Removing the last done set of a finished workout MUST be refused with an offer to
  delete the workout (CONTRACTS).
- **FR-306**: Deleting a finished workout MUST require a confirmation naming its date and set
  count. Afterwards it disappears from history, previous performance and summaries (FW-18).
- **FR-307**: Every correction and deletion MUST be one local transaction that writes an outbox
  snapshot or tombstone (Constitution II, P2 sync).

**Exercise history**

- **FR-308**: An exercise's history MUST list every finished session with done sets of that
  exercise, newest first, with the sets, reachable from the library and from a workout entry.
  Archived exercises remain viewable (FW-16).

**Custom exercises**

- **FR-309**: The lifter MUST be able to create an exercise with a name (1–60 characters), a
  logging type and optional primary and secondary muscles (FW-12, TR-06).
- **FR-310**: Exercise names MUST be unique across the catalog and the lifter's own exercises,
  compared case-folded with spaces removed (A-EX-2).
- **FR-311**: Rename MUST apply everywhere the exercise appears. Archive MUST hide it from
  search and the picker, keep its history and routines, and be reversible. Used exercises cannot
  be deleted (FW-13).
- **FR-312**: A custom exercise's logging type MUST be locked once a set uses it (CONTRACTS
  `ever_used`).
- **FR-313**: Custom exercises MUST sync as record type `exercise`, uploaded before records that
  reference them, and only the creator can see them (FW-12, P2).

**Library and form guide**

- **FR-314**: A Library tab MUST search the catalog and custom exercises by name, muscle and
  equipment, offline (TR-06).
- **FR-315**: Each exercise MUST have a "How to perform" view with numbered steps, the muscle
  figure (front and back; primary strong, secondary light) and, when the catalog has them, two
  photos alternating every 1.5 s (TR-06A).
- **FR-316**: Photos MUST load on demand from the pinned catalog revision and be cached. Without
  a connection, the view says the photos need one, and the steps and figure still work
  (TR-06A).
- **FR-317**: The figure MUST offer male or female, saved as a setting that syncs (TR-07A).
- **FR-318**: The view MUST be reachable from the library, the exercise picker and the exercise
  menu during a workout (TR-06A).
- **FR-319**: Every new screen MUST work at 200 % text, with screen-reader labels and 44 pt
  targets (FW-29). The figure has a text list of the highlighted muscles.

### Key Entities

- **Custom exercise**: owner, name, normalised name, logging type, muscles, archived flag,
  ever-used flag, revision. Synced as `exercise`.
- **History page**: the workouts after a `(date, id)` cursor, matching the filters.
- **Body figure setting**: `male` or `female`, part of settings.

## Success Criteria *(mandatory)*

- **SC-301**: With 100 finished workouts (including 10 sharing one date), paging through
  History shows each workout exactly once, in order.
- **SC-302**: After editing a past set, "Last time" and the workout summary show the new value
  with no restart.
- **SC-303**: A deleted workout is absent from History, "Last time" and the exercise history,
  and with an account it is deleted in the cloud after one sync.
- **SC-304**: A renamed custom exercise shows its new name in every past workout. An archived
  one is absent from search and present in history.
- **SC-305**: "How to perform" shows steps and the muscle figure in airplane mode for any
  catalog exercise.
- **SC-306**: History, detail, edit, library and the form guide pass the 200 % check with
  nothing cut off.

## Assumptions

- Photos are fetched from GitHub's raw content host for the pinned revision. Their licence is
  the catalog's Unlicense. Bundling all photos (about 1,700 images) is out of scope because of
  app size.
- Muscle names from the catalog are mapped to the figure's regions with a fixed table. Catalog
  muscles without a region (e.g. "neck" on some figures) are listed in text only.
- Graphs (FW-20–24) belong to P4.
