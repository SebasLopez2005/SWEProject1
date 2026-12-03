# Walkthrough video script (target 9:00, limit 10:00)

**Purpose (assignment):** explain the main SpecKit artifacts and say when we stopped improving
them and moved on to implementation.
**Speakers:** Sebastian (S) and Diego (D). Swap freely, but keep each segment's timing.
**Screen:** GitHub in a browser. Each segment opens the PR or file named under "Show". Zoom the
browser to 125 % so diffs are readable.

---

## 0:00–0:40 · Intro (S)

**Show:** the repository home page, then `apps/speckit` and `docs/part3`.

> "We're Sebastian Lopez and Diego Bonilla. For Project 3 we rebuilt our Fitness & Workout Log
> from scratch with GitHub SpecKit 1.4.5, using Claude Code as the coding agent. The inputs were
> our deliverable 1 and 2 design: 31 user stories, the training requirements, the contracts
> document and the Mermaid diagrams. Every SpecKit step is its own pull request, PR 55 through
> PR 82, so each diff shows what we changed on top of SpecKit's defaults. Every prompt is saved
> word for word in docs/part3/prompts."

## 0:40–1:20 · Baseline (D)

**Show:** PR #55, the file list.

> "PR 55 is `specify init` with nothing changed: the default templates, scripts and the Claude
> skills. We committed it untouched so every later PR shows only our edits. We picked Claude Code
> because SpecKit supports it directly, we already used it in Part 2, and it can drive the iOS
> simulator to check UI requirements."

## 1:20–3:20 · Constitution: three versions, and why we stopped (S)

**Show:** PR #56 diff, then PR #57 diff, then PR #63 diff.

> "Version 1.0.0 in PR 56 replaced every placeholder with six principles. The most important
> one, and the only non-negotiable, is offline durability: a confirmed set is never lost."

> "Then we reviewed it against our own design documents, which is PR 57, version 1.1.0. The
> review found eight problems. The biggest was a scope contradiction: our SCOPE file excluded
> rest timers and bodyweight, but the training requirements include them. We added a precedence
> order. We also overrode SpecKit's 'tests are optional' default, so every story starts with
> failing tests. We added Principle VII: build from scratch, without copying the Part 2 apps,
> in priority slices P1 to P5. We also made density measurable with the UI-04 check."

> "PR 63 is a patch, version 1.1.1. The analyze step showed that Principle I asked every task to
> cite a requirement, which setup tasks can't do. Now setup tasks cite the plan or the research
> decision instead."

> "Why we stopped there: by then every SpecKit step had exercised the constitution. The plan's
> Constitution Check passed all seven principles before and after design, the test rule
> produced the test tasks we wanted, and analyze had found the last wording problem. The one
> open item, where warm-up and mobility belong, is a scope decision for the team, not a flaw in
> a rule. So we moved on."

## 3:20–4:50 · Spec and clarify (D)

**Show:** `docs/part3/prompts/03-spec-p1-workout-recording.md` (the full prompt), then
`spec.md` scrolled to the user stories, then PR #59.

> "This is the full prompt for the P1 spec. We gave the requirement IDs with one-line meanings,
> the validation limits from CONTRACTS.md, and an explicit list of what belongs to later
> slices. SpecKit only sees the prompt and the constitution, so without the IDs it would
> invent features."

> "The spec has five stories that can each be tested alone: ad hoc logging, routines, rest,
> reuse and backdating, and units and text size. It has 33 functional requirements, each citing
> its source, and seven measurable success criteria."

> "Clarify asked five questions. We accepted four of its recommendations and overrode one: data
> recorded with no account moves into the first account that signs in. That one answer added a
> storage requirement to P1."

## 4:50–6:30 · Plan, research and data model (S)

**Show:** `docs/part3/prompts/05-plan-p1.md`, then `plan.md` Constitution Check, then
`research.md` R3, R7 and R9, then `data-model.md` state transitions.

> "The plan prompt fixed the stack and asked for three things. First, tests must run the same SQL
> as the phone. Second, every confirmed change writes an outbox snapshot that P2 can upload
> unchanged. Third, avoid the whole-app reloads that made our Part 2 apps feel laggy."

> "Research recorded thirteen decisions, each with alternatives. R3 is a small database port, so
> the repository runs on expo-sqlite on the phone and on Node's built-in SQLite in tests. R7
> stores weights as whole tenths in the unit you typed, so converting never drifts. R9 uses
> scoped change events, so recording a set only refreshes the workout screen."

> "The data model has the tables, the validation and three state machines: workout, set row and
> rest countdown. We changed research and the data model during implementation whenever the
> code proved them wrong. Research R13, the date stepper, was added while building story 4."

## 6:30–8:10 · Tasks and analyze (D)

**Show:** `tasks.md` Phase 3 (US1), then PR #62 with the analyze report.

> "Tasks produced 77 tasks in eight phases. Each story starts with failing tests, then domain
> logic, then the repository, then the UI, and ends with a simulator check. For example, T030
> records twenty sets, reopens the database and expects all twenty, with three injected storage
> failures that must not appear as recorded."

> "Analyze is read-only. It found one critical issue, one high, three medium and four low. We
> fixed the first five. Twenty-six tasks gained explicit citations. Placeholder tabs let the
> story 1 MVP build alone. The undo rule now matches between the spec and the data model. And we
> added a task for the first-time-user timing, which had no task. That brings it to 78."

## 8:10–9:40 · Repeating the cycle for P2–P5, and implementation (S)

**Show:** REPORT §7 PR table (#72 to #82), then the `specs/` folder with its five feature
folders, then PR #78's commit list, then the end of `specs/005-goals-export/tasks.md` (analyze
table), then `docs/part3/evidence/p2/14-release-live-signup-uploaded.png`.

> "After P1 we ran the same cycle four more times. Each slice has one spec PR, covering specify,
> clarify, plan, tasks and analyze, and one implement PR. That's P2 accounts and sync, P3 history
> and the exercise library, P4 progress and the muscle map, and P5 goals, export, bodyweight,
> reminders and warm-ups."

> "In every spec PR the first commit is SpecKit's raw output and the next commits are our edits,
> so the diff shows exactly what we changed. Clarify kept making real decisions. In P5 it settled
> where warm-ups and mobility go, and it deferred the Live Activity in the spec instead of quietly
> dropping it. The analyze table for each slice is at the end of its tasks file."

> "Every implement PR started with failing tests and ended with simulator screenshots in
> docs/part3/evidence. When verification found a defect, we fixed it in the same PR and recorded
> it in an artifact: research R23, migration v5, the P5 claim fix. That's Principle VI, verified
> before claimed. PRs 80 to 82 connected our hosted Supabase project. A live test passes against
> it, and signing up inside the app uploaded all 30 workouts on the phone."

> "In total, 171 of 172 tasks are done and 206 tests pass. What isn't done, like the first-time
> tester and the VoiceOver pass, is listed in section 8 of the report, not hidden. Thanks for
> watching."
