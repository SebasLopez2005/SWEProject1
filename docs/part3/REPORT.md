# CS 3365 Project 3 — Spec-Driven Development report

Team: Sebastian Lopez and Diego Bonilla. Due December 4, 2026.

Status: in progress. Each section is filled as its pull requests merge.

## 1. Repository and tooling

- **Repository:** https://github.com/SebasLopez2005/SWEProject1. The SpecKit project lives in
  [`apps/speckit`](../../apps/speckit); prompts in [`docs/part3/prompts`](prompts).
- **SpecKit:** CLI 1.4.5 from `github/spec-kit` tag `v1.4.5` (released 2026-11-25), initialized
  with `specify init --here --integration claude --script sh`. This installs the
  `/speckit-*` commands as Claude Code skills in `apps/speckit/.claude/skills` and the templates
  and scripts in `apps/speckit/.specify`.
- **Coding agent:** Claude Code with Claude Opus 5.5. Chosen because the team already used it for
  the Part 2 one-shot rounds, it is a first-class SpecKit integration, and it can run the iOS
  simulator to verify UI acceptance checks.
- **Inputs carried from deliverables 1 and 2:** the 31 FW stories, TR-01..TR-13, UI-01..UI-05,
  TR-06A, TR-07A, `SCOPE.md`, `CONTRACTS.md` and the 50 indexed Mermaid diagrams in
  [`docs/part2/design`](../part2/design).
- **Separate from earlier apps:** `apps/claude` (Repwise) and `apps/chatgpt` are one-shot outputs
  from Part 2 and are not inputs to SpecKit's generation; only the design documents are.

## 2. Constitution

File: [`apps/speckit/.specify/memory/constitution.md`](../../apps/speckit/.specify/memory/constitution.md).

| Version | PR | Prompt | What changed and why |
| --- | --- | --- | --- |
| template | SpecKit init | — | SpecKit's default template with placeholder principles, committed untouched as the baseline. |
| 1.0.0 | Constitution v1 | [01](prompts/01-constitution-v1.md) | Replaced every placeholder. Six principles: design as baseline, offline-first durability (non-negotiable), owner isolation and server integrity, exact units and dates, fast native accessible logging, verified before claimed. Added technology/security constraints and a PR-per-artifact workflow. |
| 1.1.0 | Constitution review | [02](prompts/02-constitution-review-v1.1.md) | Review against the design sources and the SpecKit templates found eight issues. Fixed a scope contradiction (`SCOPE.md` excluded rest timers and bodyweight that TR-03/TR-11 require) with a source-precedence order; forced test tasks despite the template's "tests optional" default; added Principle VII (no code copied from the Part 2 apps, P1–P5 priority slices); made density testable with the UI-04 check; listed the six save/upload states; pinned the catalog revision; marked device-only checks as unverified until run on an iPhone. |
| 1.1.1 | Constitution v1.1.1 | [08](prompts/08-constitution-v1.1.1.md) | Analyze finding C1: Principle I required every task to cite a requirement, which setup and tooling tasks cannot do. Setup tasks now cite the plan or research decision instead; story tasks still cite requirements. PATCH: intent unchanged. |

Why we stopped improving it: after v1.1.1 the constitution had been exercised by every SpecKit step on P1. Specify exposed a scope gap (TR-04/TR-05 not in any slice), the plan's Constitution Check passed 7/7 before and after design, the "tests requested" rule from v1.1.0 forced test tasks exactly as intended, and analyze found the last wording defect. The one open item, where warm-up and mobility belong, is a team scope decision rather than a rule defect, so we stopped amending and moved to implementation.

## 3. Specs per feature

Feature slices follow constitution Principle VII (P1 → P5).

| Slice | Spec | Prompt | Requirements | State |
| --- | --- | --- | --- | --- |
| P1 Offline workout recording | [`specs/001-offline-workout-recording/spec.md`](../../apps/speckit/specs/001-offline-workout-recording/spec.md) | [03](prompts/03-spec-p1-workout-recording.md) | FW-01–08, FW-10, FW-11, FW-25–31, TR-01–03, BL-06 | Clarified (5 questions, [04](prompts/04-clarify-p1.md)); planned ([05](prompts/05-plan-p1.md)) |

**P1, first generation.** The prompt listed each requirement ID with its meaning, the
`CONTRACTS.md` validation limits, and what belongs to later slices. The spec has five
independently testable stories (ad hoc logging with resume; planned routines; rest; reuse and
backdating; units and text size), 33 functional requirements each citing its source, and seven
measurable success criteria. Defaults the design did not fix (rest 120 s, RIR 0–10, 1–20 sets,
undo window) are listed as assumptions for the clarify round. Writing it exposed a constitution
gap: TR-04 and TR-05 (warm-up and mobility) are not assigned to any slice.

**P1, clarify round.** `/speckit-clarify` asked five questions, the maximum, each with a
recommended answer. We accepted four recommendations (planned rows prefill from the target;
an old unfinished workout is always offered Resume, Finish now or Discard and keeps its date;
default rest 120 s; RIR 0–5) and overrode one: device-only data moves into the first account
that signs in, without asking. That override adds a storage requirement to P1 (FR-013) so P2
can reassign ownership once.

## 4. Plans

| Slice | Plan | Prompt | Constitution Check |
| --- | --- | --- | --- |
| P1 | [`plan.md`](../../apps/speckit/specs/001-offline-workout-recording/plan.md) | [05](prompts/05-plan-p1.md) | 7/7 pass before and after design |

**P1 plan.** One Expo SDK 58 project in `apps/speckit` with four layers: routes, pure domain
rules, a data layer behind a `SqlDriver` port, and a small UI kit. The key choices and why:

- **Same SQL in tests.** The repository runs on `expo-sqlite` in the app and on Node's built-in
  `node:sqlite` in Vitest, so the durability rules are tested automatically (Constitution VI).
- **Outbox from day one.** Each confirmed change writes an immutable snapshot that matches a JSON
  Schema; P2 only adds an uploader. Rows carry `owner_id = device`, which P2 hands to the first
  account (clarification 2).
- **Exact weights.** Integer tenths in the entered unit, converted only for display
  (Constitution IV).
- **No lag.** Scoped change events instead of reloading every screen (UI-05), a lesson from the
  Part 2 apps.
- **Verified assumptions.** Versions came from npm, and the two key APIs were confirmed in the
  published packages before the plan relied on them.

The raw template from `setup-plan.sh` is committed separately, so the PR diff shows everything
the plan filled in.

## 5. Task samples

| Slice | Tasks | Prompt | Size |
| --- | --- | --- | --- |
| P1 | [`tasks.md`](../../apps/speckit/specs/001-offline-workout-recording/tasks.md) | [06](prompts/06-tasks-p1.md), [07](prompts/07-analyze-p1.md) | 78 tasks after analyze (77 generated), 8 phases, 16 test-writing tasks, 40 parallel |

**Sample from P1** (one per phase type):

```text
Setup        T005 [P]       Write the catalog builder in scripts/build-catalog.mjs per research R6:
                            download the pinned revision, fail if SHA-256 differs, map logging type ...
Foundational T014           Write migration v1 creating every table in data-model.md ... and a
                            partial unique index for one active workout per owner (FR-002)
Test first   T030 [P] [US1] Write a durability test: record 20 sets, close and reopen the database
                            file, expect 20 done sets ...; inject 3 storage failures (SC-002)
Story        T040 [US1]     Build the active workout screen ... subscribes to activeWorkout only and
                            patches the changed row from the mutation result (FR-033)
Story        T048 [US2]     Implement startFromRoutine (snapshot to entries and pending rows ...)
Verification T043 [US1]     Run quickstart scenarios 2–4 on the iPhone 17 Pro simulator in
                            airplane mode; save screenshots
Polish       T073 [P]       Development-only generator of 30 finished workouts, gated behind __DEV__
```

**What we changed after generation.** The task skill defaults to no tests; our prompt and
constitution v1.1.0 requested them, so every story starts with failing tests. A coverage check
found 8 requirements that were only implied and 7 constrained fields without a task citing them;
both were fixed, along with one wrong citation.

**Analyze round.** `/speckit-analyze` ([07](prompts/07-analyze-p1.md)) is read-only and found
1 critical, 1 high, 3 medium and 4 low issues. We approved fixes for the first five: 26 tasks
gained explicit requirement or decision citations; the tab layout now creates placeholder
screens so the US1 MVP builds alone; the undo rule was made consistent between spec and data
model; a first-time-user timing task (T078) was added for SC-004; and SC-001/SC-006 are cited.
After the fixes every requirement and success criterion maps to a task, and all 78 tasks cite a
source. The critical finding also showed that the constitution's wording was impossible to meet
for setup tasks, which leads to amendment v1.1.1.

## 5b. Implementation log

| Slice | Phases | Record | Result |
| --- | --- | --- | --- |
| P1 | 1–2 (T001–T026) | [09](prompts/09-implement-p1-foundation.md), [evidence](evidence/p1/README.md) | 26/78 tasks done; 29 tests pass; app opens offline to unit choice, then tabs |
| P1 | 3, User Story 1 (T027–T043) | [10](prompts/10-implement-p1-us1.md), [evidence](evidence/p1/README.md) | 43/78 tasks done; 58 tests pass; ad hoc logging, resume after force-quit, undo, summary and previous performance verified on the simulator |
| P1 | 4, User Story 2 (T044–T053) | [11](prompts/11-implement-p1-us2.md), [evidence](evidence/p1/README.md) | 53/78 tasks done; 71 tests pass; routines with targets, planned workout, skip, confirmed finish verified on the simulator |
| P1 | 5, User Story 3 (T054–T060) | [12](prompts/12-implement-p1-us3.md), [evidence](evidence/p1/README.md) | 60/78 tasks done; 85 tests pass; rest countdown survives a force-quit, pause/+30 s/resume/skip, one countdown verified on the simulator |
| P1 | 6, User Story 4 (T061–T065) | [13](prompts/13-implement-p1-us4.md), [evidence](evidence/p1/README.md) | 65/78 tasks done; 92 tests pass; save as routine, Finish now, earlier-date logging verified on the simulator |
| P1 | 7, User Story 5 (T066–T072) | [14](prompts/14-implement-p1-us5.md), [evidence](evidence/p1/README.md) | 72/78 tasks done; 101 tests pass; units, Convert/Keep, settings and 200 % text verified on the simulator |
| P1 | 8, Polish (T073–T077) | [15](prompts/15-implement-p1-polish.md), [evidence](evidence/p1/README.md) | 77/78 tasks done; 104 tests pass; SC-003 41–64 ms with 30+ workouts; Story 1 in a release build without Metro; T078 (first-time-user timing) open |

Implementation exposed four problems the artifacts had not predicted (an npm peer conflict, a logging-type rule that misclassified Olympic lifts, tab routes that cannot host native large titles, and a missing index route). Each fix was written back into research.md, tasks.md or plan.md in the same PR, as the constitution's workflow section requires.

## 6. Research, data model and other artifacts

To be completed.

## 7. Links

- Repository: https://github.com/SebasLopez2005/SWEProject1
- Walkthrough video: to be added.
- Demo video: to be added.
