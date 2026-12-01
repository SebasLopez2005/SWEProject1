# Prompt 10 — implement P1 User Story 1 (T027–T043)

- **Command:** `/speckit-implement` (SpecKit 1.4.5), Phase 3 only.
- **Agent:** Claude Code, Claude Opus 5.5. Requested by Sebastian Lopez.
- **Date:** 2026-12-01.

## Prompt

```text
/speckit-implement
Implement Phase 3 (User Story 1, T027–T043). Write and run the tests first, then domain,
repository and screens, then run quickstart scenarios 2–4 on the simulator and save
screenshots. Update tasks.md for any change of approach.
```

## What was built

| Tasks | Result |
| --- | --- |
| T027–T031 | 5 test files written first; 19 tests failed before implementation. |
| T032–T033 | Prefill (entry, then previous performance, converted to the entry unit) and summary. |
| T034–T036 | Repository: start (one active), add entry, record/edit by logging type, delete with renumbering and undo snapshot, finish (ad hoc rules, Finish now), discard with tombstone, previous performance, suggestion, search. Every mutation writes a schema-valid outbox snapshot. |
| T037–T042 | Exercise picker, inline `SetRow`, `EntryCard`, active workout, Train tab, summary. |
| T043 | Scenarios 2–4 on the iPhone 17 Pro simulator, 10 screenshots ([evidence](../evidence/p1/README.md)). |

Result: 58 tests pass; 43 of 78 P1 tasks done.

## Problems found and how they were handled

| Problem | Fix | Artifact |
| --- | --- | --- |
| Large titles invisible on tab screens (open since Phase 2). Isolated by trying a standard title (visible), then a transparent large-header background (visible). | `headerLargeStyle` transparent on all tabs. | evidence README |
| A test imported a helper from another test file, which would run that file's tests twice. | Moved the schema validator to `tests/schema.ts`. | — |
| A recent-order test added two exercises at the same clock instant (a tie). | Advance the test clock between adds. | — |
| ESLint `set-state-in-effect` in the draft row. | React's "adjust state when a prop changes" pattern. | — |
| Status-bar text turned dark on pushed screens; grouped-list rows after the first were indented; search capitalized the first letter. | Fixed during the simulator check. | evidence README |
| A development build cannot be tested in airplane mode (it loads JS from Metro). | Added a release-build offline run to T077. | tasks.md T077 |
| Analyze finding L1 (unused expo-haptics) | Now used: light haptic on a recorded set, error haptic on a rejected one. | — |
