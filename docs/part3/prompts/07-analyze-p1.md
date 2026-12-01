# Prompt 07 — analyze P1 and remediation

- **Command:** `/speckit-analyze` (SpecKit 1.4.5) on `specs/001-offline-workout-recording`, after
  `/speckit-tasks`.
- **Agent:** Claude Code, Claude Opus 5.5. Remediation approved by Sebastian Lopez.
- **Date:** 2026-11-30.

## Prompt

```text
/speckit-analyze
```

The command is read-only: it reports findings across spec.md, plan.md, tasks.md and
data-model.md against the constitution, and edits only after the user approves remediation.
Approved: "Yes, apply fixes" (critical, high and medium findings).

## Findings

| ID | Severity | Where | Finding | Remediation applied |
| --- | --- | --- | --- | --- |
| C1 | CRITICAL | Constitution I vs tasks.md | 26 of 77 tasks cited no requirement although Principle I says every task MUST. Setup tasks serve no single FR; test and UI tasks only implied theirs through the story label. | Each of the 26 tasks now cites its FR, SC or research decision. The constitution wording is fixed separately (v1.1.1), because `/speckit-analyze` may not change principles. |
| H1 | HIGH | T025 vs T049, T069 | The tab layout referenced Routines and Settings screens created only in US2 and US5, so the US1 MVP would not build alone. | T025 now creates placeholder Train, Routines and Settings screens; T041, T049 and T069 replace them. |
| M1 | MEDIUM | spec Assumptions vs `data-model.md` device_state.undo_snapshot | "At least 5 seconds" conflicted with "cleared by the next change". | Undo lasts until the next change to the workout or leaving the workout screen, with no time limit, in both files. |
| M2 | MEDIUM | SC-004 | No task covered the first-time-user timing criterion. | New T078: time one person new to the app and record the result. |
| M3 | MEDIUM | SC-001, SC-006 | Covered only through quickstart scenario numbers. | Cited on T043 (SC-001) and T072 (SC-006, SC-007). |
| L1 | LOW | T002 | `expo-haptics` installed but unused. | Not changed (low severity; not in the approved scope). |
| L2 | LOW | plan.md structure | `format.ts` and `devSeed.ts` missing from the tree. | Not changed. |
| L3 | LOW | T023 | Reduce Transparency fallback not stated in the task. | Not changed (stated in research R11). |
| L4 | LOW | spec terminology | FW-25–28 say "template"; the spec says "routine". | Not changed. |

## Metrics

| Metric | Before | After |
| --- | --- | --- |
| Functional requirements with ≥ 1 task | 33/33 | 33/33 |
| Success criteria with ≥ 1 task | 4/7 explicit | 7/7 |
| Tasks citing a requirement or decision | 51/77 | 78/78 |
| Critical / high / medium findings | 1 / 1 / 3 | 0 / 0 / 0 |
| Constrained fields cited in implementing tasks | all | all |
| Format errors, placeholders | 0 | 0 |

## Constitution alignment

Principles II–VII pass. P1 shows two of the six save states from Principle II ("Saved on this
device", "Not saved"); the other four need accounts and sync and arrive in P2.
