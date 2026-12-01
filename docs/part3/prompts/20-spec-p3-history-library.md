# Prompt 20 — spec, clarify, plan, tasks and analyze for P3

- **Commands:** `/speckit-specify`, `/speckit-clarify`, `/speckit-plan`, `/speckit-tasks` and
  `/speckit-analyze` on `specs/003-history-library`. Each SpecKit template was committed first.
- **Agent:** Claude Code, Claude Opus 5.5, running without supervision overnight. The owner asked
  for recommended answers everywhere.
- **Date:** 2026-12-01.

## Full prompt (feature description)

```text
P3 slice from the constitution: a lifter browses and corrects their history, follows one lift
across sessions, adds their own exercises, and learns how to perform any exercise.
Cover and cite FW-12 to FW-19 (custom exercise create/rename/archive, history list, detail,
exercise history, edit and delete finished workouts, filters), TR-06 (catalog search by name,
equipment and muscle; custom exercises with optional muscles) and TR-06A (How to perform: photo
demo from the pinned catalog revision, numbered steps, primary and secondary muscles on a
realistic male/female body figure per TR-07A, reachable from library, picker and workout).
Keep CONTRACTS.md rules: (workoutDate, id) pagination; a finished workout cannot lose its last
qualifying set (offer delete instead); a used exercise's type is locked; custom names unique
against shared and own names ignoring case and spaces (A-EX-2). Custom exercises sync through P2
as a new record type uploaded before records that use them. Graphs are P4.
```

## Context added and why

| Context | Why |
| --- | --- |
| TR-07A in the P3 prompt | TR-06A says the muscles are shown "on the same body figure" as the P4 muscle map, so the figure has to be built in P3. |
| The CONTRACTS.md rules quoted | These are the server-side and local invariants. Quoting them keeps corrections and custom exercises from weakening P1 and P2 guarantees. |
| "Sync through P2 as a new record type" | R15 designed the cloud table for this, so P3 needs only a one-line cloud migration. |

## Clarify (recommended answers taken)

There were five questions: what can be edited, paging size, photo source, which figure, and
whether custom exercises sync. The answers are recorded in `spec.md`.

## Plan

R24–R30:
- History and Library tabs;
- reusing the active-workout components for corrections;
- keyset paging on the existing index;
- custom exercises in the shared table;
- photos from the pinned revision with expo-image;
- `react-native-body-highlighter` with a muscle mapping table;
- one source for history and "Last time".

The Constitution Check passed 7/7, with the Part 2 Repwise app's use of the same open-source
figure package noted under Principle VII.

## Tasks and analyze

25 tasks (T201–T225), including 7 test tasks. A coverage pass found SC-305 (offline
"How to perform") without a task, and T224 now cites it. The other requirements reported missing
were cited inside ranges ("FR-304–FR-307"); the analyze report accepts that.
