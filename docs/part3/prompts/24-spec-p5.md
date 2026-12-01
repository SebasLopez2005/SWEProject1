# Prompt 24 — spec, clarify, plan, tasks and analyze for P5

- **Commands:** `/speckit-specify`, `/speckit-clarify`, `/speckit-plan`, `/speckit-tasks` and
  `/speckit-analyze` on `specs/005-goals-export`. Each template was committed first.
- **Agent:** Claude Code, Claude Opus 5.5, running without supervision overnight. The owner asked
  for the recommended answer to every question.
- **Date:** 2026-12-01.

## Full prompt (feature description)

```text
P5 slice from the constitution: goals, export, bodyweight, reminders and the Lock Screen rest
countdown. Cover and cite TR-09 (lift goal with target load and unit, minimum reps, optional
deadline; best qualifying set, progress and link; the 225 lb × 5 example), TR-10 (Export my data
in Profile, last 30 days default, custom and all time, sets / monthly reports / optional
bodyweight, system share sheet, offline, original units and targets separate from actuals),
TR-11 (optional bodyweight with both units, edit, delete, trend, optional target), TR-12 (opt-in
reminders with days, time, master switch, rotating original messages, tap opens Train, finishing
a workout cancels that day's reminder) and TR-13 (Live Activity and rest-end notification).
TR-04 and TR-05 (warm-ups and mobility) are in scope but no slice owns them; decide where they go.
Follow CONTRACTS sync step 3 for which records sync.
```

## Clarifications (recommended answers)

| Question | Answer | Why |
| --- | --- | --- |
| Where do TR-04 and TR-05 go? | Warm-up sets (TR-04) in P5. The mobility block (TR-05) is deferred as a gap. | Warm-ups change what counts as a working set, which P4 and goals rely on. Mobility needs content and its own timer UI and nothing depends on it. |
| Live Activity? | Deferred as a gap; the rest-end notification is built | It needs a native widget extension; the countdown already survives locking |
| File sharing | UTF-8 CSV in the cache folder, iOS share sheet | Nothing leaves without the lifter's choice |
| What syncs | Goals and bodyweight as new record types; the target and reminder preferences in settings; OS ids device-only | CONTRACTS sync 3 |
| Reminder text | Five original lines, rotated by weekday | TR-12 |

## Outputs

- `spec.md`: FR-501–FR-513, SC-501–SC-505, five user stories. The deviations are written in the
  spec as Principle I requires.
- `plan.md`, `research.md` R37–R44, `data-model.md` (SQLite v6), `contracts/screens-p5.md`,
  `quickstart.md` (8 scenarios).
- `tasks.md`: 21 tasks (T401–T421). Analyze found two issues, both resolved.
