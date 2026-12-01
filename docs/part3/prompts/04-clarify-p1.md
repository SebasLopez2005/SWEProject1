# Prompt 04 — clarify P1 spec

- **Command:** `/speckit-clarify` (SpecKit 1.4.5) on `specs/001-offline-workout-recording`.
- **Agent:** Claude Code, Claude Opus 5.5. Questions answered by Sebastian Lopez.
- **Date:** 2026-11-30.

## Prompt

```text
/speckit-clarify
Prioritize decisions that change the data model or the acceptance tests for P1 over wording.
```

## How the questions were chosen

The skill scans the spec against a fixed taxonomy (scope, data model, UX flow, quality
attributes, integrations, edge cases, constraints, terminology, completion signals) and may ask
at most five questions, one at a time, each with a recommended answer. Scope, validation and
non-functional targets were already clear from the first generation. The open items were the
defaults the spec had listed as assumptions plus two lifecycle gaps.

| # | Question | Options offered | Answer | Spec changes |
| --- | --- | --- | --- | --- |
| 1 | What should a pending planned row show pre-filled? | Target then last load (recommended); last time's actuals; empty | Target, then last time | FR-006 now defines planned-row prefill. |
| 2 | When accounts arrive in P2, what happens to workouts saved without an account? | Offer to move (recommended); always move; keep separate | **Always move** (not the recommendation) | FR-013: the first account to sign in on the device takes ownership of all device-only records; later accounts never see them. Assumption added explaining why this does not break Constitution II. |
| 3 | What happens to an unfinished workout reopened much later? | Always ask, keep date (recommended); auto-finish after 12 h; move date to today | Always ask, keep date | FR-014 adds **Finish now** and forbids automatic finish or discard; duration ends at the last recorded set. Scenario 9 and two edge cases updated. |
| 4 | What is the default rest time? | 120 s editable (recommended); 90 s; off | 120 s editable | FR-026 fixes 120 s, editable 15–600 s; Story 3 text updated; the assumption is narrowed. |
| 5 | Which RIR values are accepted? | 0–5 whole (recommended); 0–10 whole; 0–5 half steps | 0–5 whole | FR-005 and FR-020 changed from 0–10 to 0–5; the assumption removed. |

## Result

- Five questions asked and answered (the skill's maximum).
- Sections touched: Clarifications (new), User Story 1 scenario 9, User Story 3, Edge Cases,
  FR-005, FR-006, FR-013, FR-014, FR-020, FR-026, Assumptions.
- Spec quality checklist: 16/16 → 16/16 passing, no regressions.
- **Deferred:** the undo window (at least 5 s) and 1–20 sets per exercise stay as assumptions;
  both are low impact and easy to change in the plan.
- **Why the answer to question 2 matters later:** P2's data model must keep a device-only owner
  that can be reassigned once. This is recorded now so `/speckit-plan` for P1 stores records in a
  way that allows it.
