# Prompt 03 — spec for P1, offline workout recording

- **Command:** `/speckit-specify` (SpecKit 1.4.5), run from `apps/speckit` with constitution v1.1.0.
- **Agent:** Claude Code, Claude Opus 5.5. Requested by Sebastian Lopez.
- **Date:** 2026-11-30.
- **Output:** `apps/speckit/specs/001-offline-workout-recording/spec.md` and
  `checklists/requirements.md`.

## Full prompt (the feature description)

```text
P1 slice from the constitution: a lifter records a workout on their phone with no connection,
either ad hoc or from a planned routine, and never loses a confirmed set.

Cover these approved requirements, and cite their IDs in the spec:
- FW-01 start a workout and add exercises as I go; FW-08 record a workout on an earlier date
  (no future dates).
- FW-02 record a set with prefill, FW-03 the form matches the exercise type (weight+reps,
  reps only, seconds), FW-04 see previous performance, FW-05 correct or remove a set or entry
  with confirmation and immediate undo.
- TR-01 routines with ordered exercises, set count, rep or time targets, optional load and unit,
  optional target RIR range and optional rest; FW-25 save a finished workout as a routine,
  FW-26 start from a routine, FW-27 create and edit a routine, FW-28 delete a routine.
- TR-02 planned set rows with target, actual inputs and Mark done; pending, done or skipped;
  prefills are suggestions; extra sets allowed. Inline rows with one check-mark (BL-06).
- TR-03 rest countdown inside the app after a working set (pause, resume, add time, skip).
- FW-06 finish with a plain summary; planned finish needs one completed working set and a
  confirmation that turns pending rows into skips. FW-07 resume or discard an unfinished workout
  after the app is closed or the phone restarts.
- FW-10 choose kg or lb, FW-30 show the equivalent unit, FW-31 enter a set in either unit.
- FW-11 find an exercise in the bundled catalog by part of its name or muscle, recent first.
- FW-29 larger text up to 200 %.

Keep the rules from docs/part2/design/CONTRACTS.md "Domain validation" (weight 0–999.9 in the
entered unit, reps 1–999, seconds >= 1, names 1–60 characters, ad hoc finish needs a recorded set,
planned finish needs a completed working set, a used exercise type is immutable).

Out of this slice (later slices): accounts and cloud sync (P2), history browsing, editing
finished workouts and custom exercises (P3), graphs, muscle map and reports (P4), goals, export,
bodyweight, reminders and the Lock Screen countdown (P5). The P1 app must work fully on one
device without an account, while keeping every confirmed change ready to upload later.
```

## Context added and why

| Context | Why |
| --- | --- |
| Requirement IDs and their one-line meaning | SpecKit only sees the prompt and the constitution. Listing IDs keeps the spec traceable (Principle I) and stops it from inventing features. |
| The `CONTRACTS.md` validation limits | These are the numbers a spec would otherwise guess (weight, reps, name length). |
| An explicit out-of-slice list | Principle VII orders the slices; naming what belongs to P2–P5 keeps P1 small enough to build and demonstrate first. |
| "Ready to upload later" | P1 has no sync, but Principle II requires the outbox from day one, so P2 does not need to rewrite storage. |
