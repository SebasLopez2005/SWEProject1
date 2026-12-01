# Prompt 06 — tasks for P1

- **Command:** `/speckit-tasks` (SpecKit 1.4.5) on `specs/001-offline-workout-recording`.
- **Agent:** Claude Code, Claude Opus 5.5. Requested by Sebastian Lopez.
- **Date:** 2026-11-30.

## Full prompt

```text
/speckit-tasks
Tests are requested (constitution v1.1.0 Principle VI): write domain and repository test tasks
first in every story. Keep user stories in the spec's priority order and add a simulator
check task at the end of each story using the matching quickstart scenario. Size tasks so two
people can split them after the foundation is in place.
```

## Context added and why

| Context | Why |
| --- | --- |
| "Tests are requested" | The skill and `tasks-template.md` default to no test tasks unless the spec or user asks. This is exactly the override that constitution v1.1.0 finding 2 predicted; without the line the generated list would have had no tests. |
| A simulator check per story | Constitution VI: UI acceptance checks are run on the simulator with screenshots, so each story ends with evidence. |
| Two-person split | Lets Sebastian and Diego work in parallel after Phase 2. |

## Result

- **77 tasks** in 8 phases: Setup 6, Foundational 20, US1 17, US2 10, US3 7, US4 5, US5 7,
  Polish 5.
- **Tests:** 16 test-writing tasks before implementation (plus a test inside T036), and 5 simulator-check tasks.
- **MVP:** Phases 1–3 (T001–T043) produce User Story 1, demonstrable in airplane mode.
- **Parallel:** 40 tasks are marked [P].

## Validation and corrections made in this round

| Check | First result | Fix |
| --- | --- | --- |
| Checklist format (`- [ ] T### [P] [US#] description with path`) | 77/77 valid, IDs sequential | — |
| Story labels only in story phases | OK | — |
| Every spec FR cited by a task | 8 of 33 only implied (FR-004, 009, 013, 015, 017, 021, 023, 029) | Cited explicitly on the implementing tasks (T016, T018, T019, T035, T038, T048) |
| Constrained `data-model.md` fields cited as `Entity.field` | 11 uncited | Cited the 7 with real constraints (outbox fields, entry.rest_s, workout.revision, profile.owner_kind, profile.schema_version, set_row.completed_at) on T014, T019, T034; the rest are plain IDs or names |
| A wrong citation (routine delete cited FR-028) | Found in T049 | Changed to FR-019 |
| `set_row.target_*` wildcard | Ambiguous | Expanded to the six exact fields in T048 |
