# Prompt 18 — tasks and analyze for P2

- **Commands:** `/speckit-tasks`, then `/speckit-analyze`, on `specs/002-account-sync`.
- **Agent:** Claude Code, Claude Opus 5.5, running without supervision overnight.
- **Date:** 2026-12-01.

## Full prompt

```text
/speckit-tasks
Tests are requested (Constitution VI): cloud SQL tests in PGlite and sync engine tests must come
first in each phase and fail before implementation. Continue task IDs after P1 (T101+). Setup
tasks cite the plan or research decision; story tasks cite FR/SC IDs.
```

## Result

32 tasks (T101–T132) in seven phases:

- Setup: 3 tasks.
- Foundational: 7, including the migration and three test files that prove the cloud rules
  before any story.
- US1: 8.
- US2: 5.
- US3: 5.
- US4: 2.
- Polish: 2.

12 tasks write tests.

## Analyze round

A coverage pass (every FR and SC of the spec against tasks.md) found two gaps, both fixed in
the same PR:

| Finding | Fix |
| --- | --- |
| FR-204 (a known account opens offline) had no task | T117 now includes opening from the stored session offline |
| SC-206 (timing of the waiting and uploaded labels) had no task | T131 now times both against SC-206 |

No constitution conflicts. The constitution needed no amendment for P2: Principle III already
described RLS, revoked writes and no secrets on the phone.
