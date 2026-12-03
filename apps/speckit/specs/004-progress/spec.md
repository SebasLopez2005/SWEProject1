# Feature Specification: Progress, Muscle Map and Monthly Report

**Feature Branch**: `speckit/22-spec-p4`

**Created**: 2026-12-01

**Status**: Implemented (PR #77)

**Input**: User description: "P4 slice from the constitution: a lifter sees whether they are
progressing." Full prompt: `docs/part3/prompts/22-spec-p4-progress.md`.

> **Record note (2026-12-03).** The P4 spec commit in PR #76 saved SpecKit's unfilled template
> instead of the written spec, which went unnoticed because plan, research, data model, tasks
> and the analyze table were all complete and cite FR-401–FR-412 and SC-401–SC-405. This file
> restores the spec from those artifacts and prompt 22 without changing any requirement: every
> ID below means what tasks.md and plan.md already use it for.

## Clarifications

### Session 2026-12-01

The owner asked for the recommended answer to every question.

- Q: Where do the progress views live? → A: The Settings tab is renamed Profile and gains a
  "Progress" section. TR-07 places the muscle map "in Profile", and iOS shows at most five tabs.
- Q: Which chart library? → A: Our own components on the installed `react-native-svg`. Two
  simple charts do not justify Skia.
- Q: Which periods does the muscle map offer? → A: 7 days (default), 30 days and a custom range,
  as in the design's scoring proposal.
- Q: Which periods do the graphs offer? → A: 4 weeks, 12 weeks, 1 year and all time (A-GRA-3).
- Q: What is a milestone? → A: A month's heaviest set per exercise that beats every earlier best
  for that exercise. It is explainable without 1RM formulas.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - One exercise over time (Priority: P1)

Pick an exercise and see one point per finished workout: total volume (load × reps) for weighted
exercises, total reps for reps-only exercises and total seconds for timed ones, over a chosen
period. Selecting a point shows its date and value and can open that workout. (FW-20, FW-21,
FW-23, FW-24)

**Why this priority**: "Am I getting stronger at this lift?" is the main question a log answers.

**Independent Test**: with three bench workouts of known volume, open Progress, pick Bench Press
and see three points whose values match a hand calculation.

**Acceptance Scenarios**:

1. **Given** sets recorded in kg and lb and the preference set to lb, **When** the graph opens,
   **Then** every value is converted from the unrounded stored load, and only labels are rounded.
2. **Given** a reps-only exercise, **When** its graph opens, **Then** the axis reads "Total reps".
3. **Given** one finished workout for the exercise, **When** the graph opens, **Then** a sentence
   explains that a trend needs at least two workouts.
4. **Given** a selected point, **When** the lifter taps "Open workout", **Then** that workout's
   detail opens.

---

### User Story 2 - Weekly volume (Priority: P2)

See total training volume per Monday-to-Sunday week across the period, including empty weeks,
and how the last week compares with the one before. Selecting a bar lists that week's workouts.
(FW-22, FW-24)

**Why this priority**: shows overall training load, not just one lift.

**Independent Test**: with workouts in weeks 1 and 3 of a 4-week period, the chart shows four
bars, two of them zero, and the current week is labelled "This week so far".

**Acceptance Scenarios**:

1. **Given** an empty week inside the period, **When** the chart draws, **Then** that week shows
   as zero rather than being skipped.
2. **Given** a previous week with zero volume, **When** the comparison shows, **Then** it gives
   the absolute difference instead of a percentage.

---

### User Story 3 - Muscle map (Priority: P3)

See a front and back body figure shaded by estimated training volume per region, with a legend,
a sorted list of regions with exact totals, and the sets that contributed to a region when it is
tapped. The figure matches the body type chosen in settings. (TR-07, TR-07A)

**Why this priority**: shows which muscles are being trained and which are being missed.

**Independent Test**: four completed bench sets in the last 7 days score chest 4.0, and front
shoulders and triceps 2.0 each.

**Acceptance Scenarios**:

1. **Given** an exercise whose primary and secondary muscles overlap, **When** scored, **Then**
   the region counts once, at the primary weight.
2. **Given** sets of an exercise with no mappable muscles, **When** the map shows, **Then** they
   are reported as "unmapped sets".
3. **Given** a tapped region, **When** its details open, **Then** each contributing exercise and
   its share of the score is listed.

---

### User Story 4 - Monthly report (Priority: P4)

See a month's sessions, working sets and volume, its milestones, and how it compares with the
previous month on an equal number of elapsed days. (TR-08)

**Why this priority**: a periodic summary motivates and puts the graphs in context.

**Independent Test**: on December 10 the report compares December 1–10 with November 1–10.

**Acceptance Scenarios**:

1. **Given** a finished month, **When** its report opens, **Then** it compares whole months,
   capped at the shorter month's length.
2. **Given** a month with no workouts, **When** its report opens, **Then** an empty state shows.
3. **Given** a set that beats every earlier best for its exercise, **When** the month's report
   opens, **Then** it is listed as a milestone, once per exercise.

---

### Edge Cases

- Warm-up sets added in P5 are excluded from every P4 view (only `phase = 'working'` counts).
- A correction or deletion in history, or a sync from another phone, changes every view the next
  time it shows.
- Workout dates are calendar-date strings, so a timezone change never moves a workout to another
  week or month.
- Archived and custom exercises are included.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-401**: The app MUST graph one exercise as one point per finished workout: volume in the
  display unit for weighted exercises, total reps for reps-only and total seconds for timed
  exercises, converting each set from its stored unit without rounding (FW-20, FW-23; R31).
- **FR-402**: The lifter MUST be able to choose the period: 4 weeks, 12 weeks, 1 year or all time
  (FW-21; R34).
- **FR-403**: The app MUST show weekly volume in Monday weeks, zero-filling empty weeks, marking
  the current week as partial and comparing the last two weeks (FW-22; R34).
- **FR-404**: Selecting a point or bar MUST show its values and open the workout, or list the
  week's workouts (FW-24).
- **FR-405**: Every chart MUST have a one-sentence text summary and an accessible table of its
  numbers, and fewer than two points MUST explain why there is no trend (CONTRACTS presentation
  rules; R32).
- **FR-406**: The app MUST score regions from done working sets: 1.0 per primary and 0.5 per
  secondary region, counting an overlapping region once at 1.0, with bands 0, under 3, under 6,
  under 10 and 10+ (TR-07; R33).
- **FR-407**: The muscle map MUST show the front and back figure, a legend, and a list of regions
  sorted by score with exact totals, and MUST say that it is an estimate from set logs and
  catalog muscle tags (TR-07).
- **FR-408**: The muscle map MUST offer 7 days, 30 days and a custom range, MUST list each
  region's contributing exercises when tapped, and MUST draw the body type chosen in settings
  (TR-07, TR-07A).
- **FR-409**: The monthly report MUST show sessions, working sets, volume and milestones, and
  compare with the previous month on equal elapsed days (TR-08; R34).
- **FR-410**: The Settings tab MUST be renamed Profile with a "Progress" section linking the
  three views, keeping five tabs (R35).
- **FR-411**: Every P4 view MUST reflect corrections, deletions and synced changes without
  restarting the app (R36).
- **FR-412**: Every P4 view MUST work offline, at 200 % text, with 44 pt touch targets
  (Constitution V).

### Key Entities

- **Series point**: workout id, date, value (data-model.md `SeriesPoint`).
- **Week bucket**: week start, value, workout ids, partial flag (`WeekBucket`).
- **Region score**: region slug, score, band, contributions (`RegionScore`).
- **Month report**: month, in-progress flag, days compared, current and previous totals,
  milestones (`MonthReport`).

No new stored data: P4 reads the P1–P3 tables.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-401**: Exercise series and weekly volume match hand-computed fixtures exactly, including
  mixed kg and lb sets and zero-filled weeks.
- **SC-402**: Muscle scores match the hand-computed bench example (chest 4.0, shoulders and
  triceps 2.0) and the overlap and unmapped rules.
- **SC-403**: The month report compares equal elapsed days and lists milestones as defined.
- **SC-404**: Deleting a set lowers the exercise series and the region score the next time the
  view shows.
- **SC-405**: All nine quickstart scenarios pass on the simulator, including 200 % text.

## Assumptions

- Warm-up and mobility rows, added later, are excluded by the working-set filter.
- Estimated 1RM is not shown; volume comes first in the design and 1RM formulas disagree at high
  reps.
- Performance target: each screen computes in under 100 ms with one year of data (plan.md).
