# CS 3365 Project 3 — Spec-Driven Development report

Team: Sebastian Lopez and Diego Bonilla. Due December 4, 2026.

**Status (December 2, 2026).** All five slices are specified, clarified, planned, broken into tasks,
analyzed and built, one SpecKit cycle per slice:
- P1: offline recording.
- P2: accounts and sync.
- P3: history, corrections and the exercise library.
- P4: progress, muscle map and reports.
- P5: goals, export, bodyweight, reminders and warm-ups.

- **Tasks and tests:** 171 of 172 tasks are done (P1 77/78, P2 32/32, P3 25/25, P4 16/16,
  P5 21/21). 206 automated tests pass, including the cloud SQL run in Postgres (PGlite).
- **App:** every slice was verified on the iPhone 17 Pro simulator, with screenshots in
  [`evidence/`](evidence). The final Release build runs without a development server
  ([P5 evidence](evidence/p5/README.md)).
- **Open items (§8):**
  - T078 needs a tester who has never used the app.
  - The live Supabase project is connected, tested from Node, and a sign-up inside the app
    uploaded all 30 workouts on the simulator.
  - TR-05 mobility and the TR-13 Live Activity are documented deviations.

Every step has its own pull request ([§7](#7-links)), and every prompt is recorded word for word
in [`prompts/`](prompts).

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

Why we stopped improving it: after v1.1.1 the constitution had been exercised by every SpecKit step on P1. Specify exposed a scope gap (TR-04/TR-05 not in any slice), the plan's Constitution Check passed 7/7 before and after design, the "tests requested" rule from v1.1.0 forced test tasks exactly as intended, and analyze found the last wording defect. The one open item, where warm-up and mobility belong, is a team scope decision rather than a rule defect, so we stopped amending and moved to implementation. The P5 clarify round later settled it inside the slice's spec (warm-ups built, mobility deferred) without changing a principle, which confirmed that no further amendment was needed.

## 3. Specs per feature

Feature slices follow constitution Principle VII (P1 → P5).

| Slice | Spec | Prompt | Requirements | State |
| --- | --- | --- | --- | --- |
| P1 Offline workout recording | [`specs/001-offline-workout-recording/spec.md`](../../apps/speckit/specs/001-offline-workout-recording/spec.md) | [03](prompts/03-spec-p1-workout-recording.md) | FW-01–08, FW-10, FW-11, FW-25–31, TR-01–03, BL-06 | Clarified, planned, tasked, analyzed, implemented (77/78 tasks) |
| P2 Accounts and sync | [`specs/002-account-sync/spec.md`](../../apps/speckit/specs/002-account-sync/spec.md) | [16](prompts/16-spec-p2-account-sync.md) | FW-09, sign-in from `SCOPE.md`, CONTRACTS sync 1–8 | Implemented (32/32); hosted Supabase connected and live-tested (§8) |
| P3 History, corrections, exercise library | [`specs/003-history-library/spec.md`](../../apps/speckit/specs/003-history-library/spec.md) | [20](prompts/20-spec-p3-history-library.md) | FW-12–19, TR-06, TR-06A, TR-07A | Implemented (25/25) |
| P4 Progress, muscle map, reports | [`specs/004-progress/spec.md`](../../apps/speckit/specs/004-progress/spec.md) | [22](prompts/22-spec-p4-progress.md) | FW-20–24, TR-07, TR-07A, TR-08 | Implemented (16/16) |
| P5 Goals, export, bodyweight, reminders, warm-ups | [`specs/005-goals-export/spec.md`](../../apps/speckit/specs/005-goals-export/spec.md) | [24](prompts/24-spec-p5.md) | TR-04, TR-09–TR-13 | Implemented (21/21); TR-05 and the Live Activity deferred (§8) |
| Warm-up (TR-04) assigned to P5; mobility (TR-05) | — | [24](prompts/24-spec-p5.md) | TR-04, TR-05 | Decided in the P5 clarify round: warm-ups built, mobility deferred |

The full feature description and context table for P2–P5 are in each slice's spec prompt
record (16, 20, 22, 24). Each one quotes its requirement IDs and the CONTRACTS rules, and says
what belongs to later slices, as the P1 prompt below does.

**Full P1 prompt** (feature description given to `/speckit-specify`; the record with its
context table is [prompt 03](prompts/03-spec-p1-workout-recording.md)):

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

**Context added, and why:**

- **Requirement IDs, each with a one-line meaning.** SpecKit sees only the prompt and the
  constitution. The IDs keep the spec traceable and stop it from inventing features.
- **The `CONTRACTS.md` validation limits.** These are numbers the spec would otherwise guess.
- **An explicit list of what belongs to later slices.** It keeps P1 small enough to build and
  demonstrate first, as Principle VII requires.
- **"Ready to upload later".** Principle II requires the outbox from the first slice, so P2 does
  not have to rewrite storage.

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

### 3.1 Full prompts and added context for P2–P5

Each prompt below is the exact feature description given to `/speckit-specify`. The prompt
records linked in each heading also hold the clarify questions and answers.

**P2, accounts and sync** ([prompt 16](prompts/16-spec-p2-account-sync.md)):

```text
P2 slice from the constitution: a lifter signs in with email and password, everything recorded
on the phone (including what was recorded before signing in) uploads automatically when there is
a connection, and nothing is lost when uploads fail, credentials expire or two phones disagree.

Cover and cite: FW-09 (log offline, upload later; show waiting vs uploaded; automatic upload);
SCOPE.md sign-in clarification (email/password, first sign-in needs a connection, a known account
opens offline); P1 clarification 2 (device data moves into the first account); CONTRACTS.md
"Local transaction and sync protocol" steps 1-8 (ordered outbox, one in-flight op per aggregate,
receipts and idempotency, change feed with cursor and tombstones, conflicts keep both versions
with no last-write-wins, failure classes, safe sign-out) and "Storage and authorization"
(default deny, RLS reads, writes only through an owner-checked RPC, no secret keys in the app).
Use the six save states from Constitution II.

Queue roots that exist after P1: workouts, routines, settings. Later slices add custom
exercises, goals, bodyweight and reminders to the same mechanism. Background sync while the OS
has suspended the app is out of scope.

No cloud project may be created or restored without the owner, so the slice must also work and
be testable without one: say "not configured" in the app, and provide a development-only test
server that a release build cannot reach.
```

Context added, and why:

- **CONTRACTS.md sync steps 1–8, cited by number.** The sync protocol was already designed in
  deliverable 2; citing it stops the spec from inventing a different one.
- **P1 clarification 2.** P1 promised that device data moves into the first account, so P2 has
  to deliver it.
- **The six save states from Constitution II.** Naming them makes the status requirement
  testable.
- **"Works without a cloud project."** No hosted project could be created without the owner, so
  the spec had to say how the slice is used and tested without one (a gated development server).

**P3, history, corrections and exercise library** ([prompt 20](prompts/20-spec-p3-history-library.md)):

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

Context added, and why:

- **TR-07A in a P3 prompt.** TR-06A shows muscles "on the same body figure" as the P4 muscle map,
  so the figure had to be built here.
- **The CONTRACTS.md rules quoted.** Paging, the last-set rule, locked exercise types and unique
  custom names are invariants; quoting them keeps corrections from weakening P1 and P2.
- **"Sync through P2 as a new record type."** Research R15 designed the cloud table for this, so
  P3 needed only a one-line cloud migration.

**P4, progress, muscle map and monthly report** ([prompt 22](prompts/22-spec-p4-progress.md)):

```text
P4 slice from the constitution: a lifter sees whether they are progressing. Cover and cite FW-20
to FW-24 (per-exercise graph with volume, reps-only and timed variants; period selector 4 weeks,
12 weeks, 1 year, all time; weekly volume with Monday weeks and zero-filled gaps; point
selection opens the workout), TR-07 (estimated training-volume muscle map, front and back,
legend, exact totals, accessible list, tap a region for contributions; scoring: primary 1.0,
secondary 0.5 per completed working set, bands 0, <3, <6, <10, 10+), TR-07A (male/female
figure from settings) and TR-08 (monthly report: sessions, working sets, volume, milestones,
comparison with the previous month on equal elapsed days). Keep CONTRACTS presentation rules:
every chart has a text summary and an accessible table; fewer than two points explains why.
Derive everything from the same local records as history so corrections and sync update it.
```

Context added, and why:

- **The scoring rule and bands written into the prompt.** They are the design's proposal; giving
  them verbatim stops the spec from inventing a different, unexplainable score.
- **CONTRACTS presentation rules.** Every chart needs a text summary and a table for
  accessibility (Constitution V).
- **"Derive everything from the same local records as history."** Corrections and sync then
  update the graphs with no cache to invalidate.

**P5, goals, export, bodyweight, reminders and warm-ups** ([prompt 24](prompts/24-spec-p5.md)):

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

Context added, and why:

- **The TR-04/TR-05 question asked explicitly.** The constitution left warm-ups and mobility in
  no slice; asking the spec to decide settled it inside the slice, without amending a principle.
- **CONTRACTS sync step 3.** It decides which new records sync, so goals and bodyweight became
  record types and device-only notification ids stayed on the phone.
- **Every TR item's details.** For example the 225 lb × 5 goal example, so acceptance scenarios
  could be checked against the design's own numbers.

## 4. Plans

| Slice | Plan | Prompt | Constitution Check |
| --- | --- | --- | --- |
| P1 | [`plan.md`](../../apps/speckit/specs/001-offline-workout-recording/plan.md) | [05](prompts/05-plan-p1.md) | 7/7 pass before and after design |
| P2 | [`plan.md`](../../apps/speckit/specs/002-account-sync/plan.md) | [17](prompts/17-plan-p2.md) | 7/7; Supabase migration with RLS, a checked RPC and PGlite tests (research R14–R23) |
| P3 | [`plan.md`](../../apps/speckit/specs/003-history-library/plan.md) | [20](prompts/20-spec-p3-history-library.md) | 7/7; SQLite v4, two tabs, a table-driven cloud type list (R24–R30) |
| P4 | [`plan.md`](../../apps/speckit/specs/004-progress/plan.md) | [22](prompts/22-spec-p4-progress.md) | 7/7; read-only, no schema change, own SVG charts (R31–R36) |
| P5 | [`plan.md`](../../apps/speckit/specs/005-goals-export/plan.md) | [24](prompts/24-spec-p5.md) | 7/7; one Complexity Tracking row (rebuilding `set_row` for warm-ups) (R37–R44) |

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

**Full P1 plan prompt** ([prompt 05](prompts/05-plan-p1.md)):

```text
/speckit-plan
Plan P1 as a new Expo app in apps/speckit using the fixed stack from the constitution
(Expo SDK, React Native, TypeScript, Expo Router, expo-sqlite; no server in this slice).
Check current package versions instead of assuming them. Use the local transaction and sync
protocol, storage rules and domain validation in docs/part2/design/CONTRACTS.md, and the data
model diagrams 04-data-model.mmd and 05-training-data.mmd, reduced to what P1 needs.
Requirements for the design:
- repository tests must run the same SQL as the device (Constitution VI);
- every confirmed change writes an immutable outbox snapshot that P2 can upload unchanged,
  and the device-only owner can be handed to the first account once (clarification 2);
- the catalog is the pinned Free Exercise DB revision, verified by SHA-256, bundled for offline
  first launch;
- avoid the whole-app reloads that made the Part 2 apps feel laggy (UI-05).
Fill the Constitution Check for all seven principles before and after design.
```

**Context added, and why:**

- **"Check current versions".** Guessing package versions would date the plan, so we checked
  npm. Expo 58.1.0 is the stable release; 59 is only a canary.
- **`CONTRACTS.md` and the two data-model diagrams.** They already define the transaction,
  outbox, validation and ownership rules, so the plan reduces them to P1 instead of inventing
  new ones.
- **Same-SQL testing.** Without it the plan would mock the database, and the durability rule
  could not be tested automatically.
- **Clarification 2.** It changes storage now: an `owner_id` that can be reassigned once.
- **The UI-05 lag lesson.** It led to scoped change events (R9).

**Plan changes made during implementation.**

- The routes became `(tabs)/{train,routines,settings}/_layout.tsx`. On iOS 26, native
  large titles need a stack inside each tab.
- A root `index.tsx` redirect was added.

Both changes went into `plan.md` in the PR that found them.

### 4.1 Plans for P2–P5

**P2 plan prompt** ([prompt 17](prompts/17-plan-p2.md)):

```text
/speckit-plan
Plan P2 inside the existing apps/speckit Expo app. Backend: Supabase as selected in SCOPE.md
(Auth email/password, Postgres, RLS, RPC); follow Expo's current Supabase guide for the client
instead of assuming. Reuse the P1 outbox as the upload queue; do not change how recording works.
The cloud function must implement CONTRACTS.md sync steps 4-8 (receipts, revisions, feed with
cursor, tombstones, conflicts that keep both versions) and "Storage and authorization" (default
deny, revoked writes, SECURITY DEFINER with fixed search_path, auth.uid() only).
No cloud project can be created without the owner, so the SQL must be testable locally and the
engine testable against more than one implementation of the gateway.
Fill the Constitution Check for all seven principles before and after design.
```

- **Context added:** "follow Expo's current Supabase guide" (session storage on React Native
  changes often; the guide gave `expo-sqlite/localStorage`, R14), "reuse the P1 outbox" (P1's
  promise), the CONTRACTS server rules (so the RPC can't weaken them), and "testable locally"
  (PGlite for the cloud SQL, R22).
- **Key decisions:** one cloud table of record snapshots so later slices add types without
  server changes (R15); a single owner-checked write function, `apply_mutation`, and a paged
  feed, `pull_changes`, read through row-level security (R16, R17); coalescing the queue to the
  newest snapshot per record (R19); failure classes with bounded retries (R21).
- **Changed during implementation:** R23 was added when cascade deletes turned out never to run
  inside device transactions.

**P3 plan.** P3, P4 and P5 ran specify, clarify, plan, tasks and analyze in one session per
slice; the plan step used the slice's spec and clarifications as its input, recorded in the
same prompt file ([20](prompts/20-spec-p3-history-library.md)).

- **Key decisions (R24–R30):** two new tabs, History and Library; corrections reuse the
  active-workout components so finished and active workouts follow one set of rules; keyset
  paging on the existing index; custom exercises in the shared exercise table; catalog photos
  from the pinned revision; one source for history and "Last time".
- **Constitution Check:** 7/7. Principle VII noted that the Part 2 Repwise app used the same
  open-source body-figure package, which is a dependency, not copied code.

**P4 plan** ([22](prompts/22-spec-p4-progress.md)).

- **Key decisions (R31–R36):** read-only, with no new table, sync type or cloud migration; a
  point is one workout, summed in the display unit from unrounded values (Constitution IV); our
  own SVG charts instead of a chart library that would pull in Skia; the design's muscle scoring
  unchanged; Monday weeks on date strings; the Settings tab renamed Profile.
- **Changed by analyze:** the warm-up exclusion had no mechanism, so the query filters
  `phase = 'working'`.

**P5 plan** ([24](prompts/24-spec-p5.md)).

- **Key decisions (R37–R44):** goals evaluated from the best qualifying working set; goals and
  bodyweight as sync record types (one-line cloud migration); CSV export written to the cache
  folder and shared through the iOS share sheet; one notification scheduler that owns every OS
  request id; warm-ups as a `warmup` phase of `set_row`; the deferred items written down (R44).
- **Complexity Tracking (the only entry in any plan):** SQLite cannot alter a CHECK constraint,
  so migration v6 rebuilds `set_row`; a separate warm-up table would split every set query in
  two.

## 5. Task samples

| Slice | Tasks | Prompt | Size |
| --- | --- | --- | --- |
| P1 | [`tasks.md`](../../apps/speckit/specs/001-offline-workout-recording/tasks.md) | [06](prompts/06-tasks-p1.md), [07](prompts/07-analyze-p1.md) | 78 tasks after analyze (77 generated), 8 phases, 16 test-writing tasks, 40 parallel |
| P2 | [`tasks.md`](../../apps/speckit/specs/002-account-sync/tasks.md) | [18](prompts/18-tasks-analyze-p2.md) | 32 tasks (T101–T132) |
| P3 | [`tasks.md`](../../apps/speckit/specs/003-history-library/tasks.md) | [20](prompts/20-spec-p3-history-library.md) | 25 tasks (T201–T225) |
| P4 | [`tasks.md`](../../apps/speckit/specs/004-progress/tasks.md) | [22](prompts/22-spec-p4-progress.md) | 16 tasks (T301–T316), analyze table at the end |
| P5 | [`tasks.md`](../../apps/speckit/specs/005-goals-export/tasks.md) | [24](prompts/24-spec-p5.md) | 21 tasks (T401–T421), analyze table at the end |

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
| P2 | Spec → plan → tasks → implement (T101–T132) | [16](prompts/16-spec-p2-account-sync.md), [17](prompts/17-plan-p2.md), [18](prompts/18-tasks-analyze-p2.md), [19](prompts/19-implement-p2.md), [evidence](evidence/p2/README.md) | 32/32 tasks; 148 tests; cloud SQL tested in Postgres (PGlite); sync scenarios 1–6 on the simulator with the dev test server; device foreign-key defect from P1 found and fixed; live Supabase not verified (no project without the owner) |
| P3 | Spec → plan → tasks → implement (T201–T225) | [20](prompts/20-spec-p3-history-library.md), [21](prompts/21-implement-p3.md), [evidence](evidence/p3/README.md) | 25/25 tasks; 170 tests; history, corrections, custom exercises, form guides and body figure verified on the simulator, including 200 %; a stuck-migration defect found and fixed with migration v5 |
| P4 | Spec → plan → tasks → implement (T301–T316) | [22](prompts/22-spec-p4-progress.md), [23](prompts/23-implement-p4.md), [evidence](evidence/p4/README.md) | 16/16 tasks; 186 tests; per-exercise and weekly graphs, muscle map with contributions, and monthly report verified on the simulator against hand-checked numbers; read-only slice with no schema change |
| P5 | Spec → plan → tasks → implement (T401–T421) | [24](prompts/24-spec-p5.md), [25](prompts/25-implement-p5.md), [evidence](evidence/p5/README.md) | 21/21 tasks; 206 tests; goals, bodyweight, CSV export via the share sheet, reminders and rest-end alert (real permission prompt and request ids), warm-up sets verified on the simulator; TR-05 mobility and the TR-13 Live Activity deferred as documented gaps; two earlier sync defects found and fixed |

Implementation exposed four problems the artifacts had not predicted (an npm peer conflict, a logging-type rule that misclassified Olympic lifts, tab routes that cannot host native large titles, and a missing index route). Each fix was written back into research.md, tasks.md or plan.md in the same PR, as the constitution's workflow section requires.

## 6. Research, data model and other artifacts

`/speckit-plan` produced five artifacts next to the spec. We kept each one and edited it
whenever implementation proved it wrong. Every artifact lives in
[`specs/001-offline-workout-recording/`](../../apps/speckit/specs/001-offline-workout-recording/).

### 6.1 research.md: 13 decisions, each with rationale and rejected alternatives

| # | Decision | Why it matters | Changed during implementation? |
| --- | --- | --- | --- |
| R1 | Expo SDK 58, React Native 0.88, React 19.3, Expo Router native tabs | Current stable versions, confirmed on npm rather than assumed | **Yes.** An npm peer conflict (react 19.3.0 vs a transitive 19.3.1 peer) was solved with `legacy-peer-deps` and written into R1 (T001). |
| R2 | `expo-sqlite`, WAL, one exclusive transaction per change | A confirmed set is never half-written (Principle II) | No |
| R3 | A `SqlDriver` port with a `node:sqlite` adapter for tests | Tests run the device's SQL, so durability is tested, not mocked | No; 104 tests run on it |
| R4 | UUID v4 for records; UUID v5 for catalog IDs from a fixed namespace | Stable exercise IDs across catalog rebuilds | No |
| R5 | `owner_id = device` plus an outbox of immutable snapshots | P2 can upload without rewriting storage (clarification 2) | No |
| R6 | Pinned Free Exercise DB revision, SHA-256 check, logging-type rule | Offline first launch with exact provenance | **Yes.** The rule sent Hang Clean and "Push Up to Side Plank" to timed sets. The "hang" keyword was removed and one override added; the counts (650/102/124) were recorded. |
| R7 | Weights as integer tenths of the entered unit; conversion only for display | No rounding drift (SC-007) | No; the five-switch test proves it |
| R8 | Rest stored as a deadline (running) or remaining time (paused) | The countdown survives a force-quit | **Yes.** Ad hoc workouts cannot know whether another set remains, so rest now starts after every ad hoc set (T057). |
| R9 | Scoped change events; screens reload only their scope, and only when focused | Fixes the lag of the Part 2 apps (UI-05) | No; measured at 41–64 ms per set |
| R10 | In-app text scale 100–200 % | FW-29 at a predictable layout | Partly. The 200 % pass (T071) produced layout rules in `kit.tsx`. |
| R11 | Dark theme, Liquid Glass with a solid fallback | Native iOS 26 look | No |
| R12 | Vitest for domain and repository; simulator for UI; device-only items marked unverified | Constitution VI | No |
| R13 | In-app day stepper for earlier dates | **Added during T064.** Avoided a new native date-picker dependency and makes future dates impossible to choose. | New |

### 6.2 data-model.md: tables, rules and state machines

- **Entities.** `profile`, `settings`, `exercise` (catalog, read-only), `workout`, `entry`,
  `set_row`, `routine` with `routine_item`, `device_state` (never synced: rest countdown and the
  undo snapshot) and `outbox`.
- **Key rules.**
  - There is one active workout per owner, enforced by a partial unique index.
  - Loads are integer tenths plus a unit.
  - Workout dates are `YYYY-MM-DD` strings, so a timezone change never moves them.
  - Routines are copied into the workout when it starts, so editing a routine never changes
    past workouts.
- **State machines.**
  - Workout: active → finished, or discarded.
  - Set row: pending → done or skipped, with undo.
  - Rest: none → running ⇄ paused → done.
- **Change made during US2.** An undone planned row keeps its last values as a draft. The undo
  snapshot is cleared by the next change or by leaving the screen. The analyze round fixed the
  wording in the spec and the data model together.

### 6.3 contracts/

| File | Contents | How it was used |
| --- | --- | --- |
| [`repository.md`](../../apps/speckit/specs/001-offline-workout-recording/contracts/repository.md) | Every read and mutation, its errors and the change scopes it emits | The repository API was built to this table; `setEntryUnit` and the reuse methods match it. |
| [`outbox-operation.schema.json`](../../apps/speckit/specs/001-offline-workout-recording/contracts/outbox-operation.schema.json) | JSON Schema for one pending change | Tests validate every operation against it with `ajv`. |
| [`screens.md`](../../apps/speckit/specs/001-offline-workout-recording/contracts/screens.md) | Route map, set-row layout and the save-state label | Guided the screens. The 150 % wrap rule came from here. |

### 6.4 quickstart.md and checklists

- **quickstart.md.** Setup, automated checks and ten simulator scenarios mapped to the success
  criteria. Each story's last task runs its scenarios. The results and 45 screenshots are in
  [`evidence/p1`](evidence/p1/README.md).
- **checklists/requirements.md.** SpecKit's spec-quality checklist, 16 of 16 items passing
  before planning.
- **Extra content from earlier deliverables.** The 31 FW stories, TR-01–TR-13, `CONTRACTS.md`
  and the indexed Mermaid diagrams in [`docs/part2/design`](../part2/design) were inputs to the
  constitution and plan prompts. Diagrams 04 and 05 (data model) were reduced to the P1 tables.

## 7. Links

- **Repository:** https://github.com/SebasLopez2005/SWEProject1. The SpecKit app is in
  [`apps/speckit`](../../apps/speckit); its README covers setup and running.
- **Walkthrough video (≤ 10 min):** link to be added after upload. Slides presented in it:
  [`videos/walkthrough-slides.pdf`](videos/walkthrough-slides.pdf).
- **Demo video (≤ 10 min):** link to be added after upload.
- **Evidence:** [P1](evidence/p1/README.md), [P2](evidence/p2/README.md), [P3](evidence/p3/README.md), [P4](evidence/p4/README.md), [P5](evidence/p5/README.md).

**Pull requests, one per SpecKit step, stacked in order:**

| PR | Step |
| --- | --- |
| [#55](https://github.com/SebasLopez2005/SWEProject1/pull/55) | SpecKit 1.4.5 init, unmodified defaults (baseline for every diff) |
| [#56](https://github.com/SebasLopez2005/SWEProject1/pull/56) | Constitution v1.0.0 |
| [#57](https://github.com/SebasLopez2005/SWEProject1/pull/57) | Constitution v1.1.0, review round |
| [#58](https://github.com/SebasLopez2005/SWEProject1/pull/58) | Spec 001, P1 |
| [#59](https://github.com/SebasLopez2005/SWEProject1/pull/59) | Clarify 001 |
| [#60](https://github.com/SebasLopez2005/SWEProject1/pull/60) | Plan 001 with research, data model, contracts, quickstart |
| [#61](https://github.com/SebasLopez2005/SWEProject1/pull/61) | Tasks 001 |
| [#62](https://github.com/SebasLopez2005/SWEProject1/pull/62) | Analyze 001 and remediation |
| [#63](https://github.com/SebasLopez2005/SWEProject1/pull/63) | Constitution v1.1.1 |
| [#64](https://github.com/SebasLopez2005/SWEProject1/pull/64) | Implement Setup and Foundation (T001–T026) |
| [#65](https://github.com/SebasLopez2005/SWEProject1/pull/65) | Implement US1, ad hoc logging (T027–T043) |
| [#66](https://github.com/SebasLopez2005/SWEProject1/pull/66) | Implement US2, routines (T044–T053) |
| [#67](https://github.com/SebasLopez2005/SWEProject1/pull/67) | Implement US3, rest (T054–T060) |
| [#68](https://github.com/SebasLopez2005/SWEProject1/pull/68) | Implement US4, reuse and catch-up (T061–T065) |
| [#69](https://github.com/SebasLopez2005/SWEProject1/pull/69) | Implement US5, units and text size (T066–T072) |
| [#70](https://github.com/SebasLopez2005/SWEProject1/pull/70) | Implement Polish (T073–T077) |
| [#71](https://github.com/SebasLopez2005/SWEProject1/pull/71) | Report completion and video scripts |
| [#72](https://github.com/SebasLopez2005/SWEProject1/pull/72) | Spec, clarify, plan, tasks, analyze 002 (P2 accounts and sync) |
| [#73](https://github.com/SebasLopez2005/SWEProject1/pull/73) | Implement P2 (T101–T132) |
| [#74](https://github.com/SebasLopez2005/SWEProject1/pull/74) | Spec, clarify, plan, tasks, analyze 003 (P3 history and library) |
| [#75](https://github.com/SebasLopez2005/SWEProject1/pull/75) | Implement P3 (T201–T225) |
| [#76](https://github.com/SebasLopez2005/SWEProject1/pull/76) | Spec, clarify, plan, tasks, analyze 004 (P4 progress) |
| [#77](https://github.com/SebasLopez2005/SWEProject1/pull/77) | Implement P4 (T301–T316) |
| [#78](https://github.com/SebasLopez2005/SWEProject1/pull/78) | Spec, clarify, plan, tasks, analyze 005 (P5 goals, export, bodyweight, reminders) |
| [#79](https://github.com/SebasLopez2005/SWEProject1/pull/79) | Implement P5 (T401–T421) and final report update |
| [#80](https://github.com/SebasLopez2005/SWEProject1/pull/80) | Connect the hosted Supabase project and live-test it |
| [#81](https://github.com/SebasLopez2005/SWEProject1/pull/81) | Report: list PR #80 |
| [#82](https://github.com/SebasLopez2005/SWEProject1/pull/82) | In-app sign-up against the hosted Supabase project |
| [#83](https://github.com/SebasLopez2005/SWEProject1/pull/83) | Walkthrough video script |
| [#84](https://github.com/SebasLopez2005/SWEProject1/pull/84) | Extra credit: peer quality review and ethical considerations (Diego) |
| [#85](https://github.com/SebasLopez2005/SWEProject1/pull/85) | Restore the P4 spec, committed as the blank template |
| [#86](https://github.com/SebasLopez2005/SWEProject1/pull/86) | Full P2–P5 spec prompts and plan explanations in the report |
| [#87](https://github.com/SebasLopez2005/SWEProject1/pull/87) | EAS setup for a TestFlight build |
| [#88](https://github.com/SebasLopez2005/SWEProject1/pull/88) | Walkthrough script for the 28-slide deck |
| [#89](https://github.com/SebasLopez2005/SWEProject1/pull/89) | Word-for-word walkthrough script |
| [#90](https://github.com/SebasLopez2005/SWEProject1/pull/90) | Word-for-word demo script |
| [#91](https://github.com/SebasLopez2005/SWEProject1/pull/91) | Walkthrough slides added; video scripts removed |

## 8. Gaps and how the artifacts were adjusted

### 8.1 Gaps found while building P1, and the artifact each one changed

| Found in | Gap | Adjustment |
| --- | --- | --- |
| Analyze | Constitution I could not be met by setup tasks | Constitution v1.1.1 |
| Analyze | The US1 MVP could not build without the later tabs | T025 creates placeholder tabs; tasks.md updated |
| Analyze | SC-004 had no task | T078 added |
| T001 | npm peer conflict | research R1 and `.npmrc` |
| T005 | The catalog rule misclassified hang and plank variants | research R6 rule and override |
| T041 | Large titles invisible inside plain tabs | plan.md structure, with a stack per tab |
| T041 | Unmatched route at `/` | `index.tsx` redirect, recorded in plan.md |
| US2 | Undo of a planned row lost its values | data-model.md undo rule |
| US3 | "Another working set remains" is undefined for ad hoc workouts | research R8 |
| US4 | No date-picker dependency in the plan | research R13 (day stepper) |
| US5 | The text-size picker wrapped at 200 %; rest bar, lists and editor clipped | T071 fixes, recorded in prompt 14 |
| Polish | Number fields and segments below 44 pt | T075 fixes |

### 8.2 Gaps found while building P2–P5

| Found in | Gap | Adjustment |
| --- | --- | --- |
| P2 sync run | Cascade deletes never ran inside device transactions (since P1) | Driver turns foreign keys on; migration v3; research R23 |
| P2 sync run | Every new phone produced a settings conflict | Only a new account takes the phone's settings |
| P3 simulator | A development database stuck at v4 refused exercise operations | Migration v5 plus a regression test |
| P3 simulator | Finished-workout delete promised an undo; body-figure toggle missing | Fixed in the same PR, recorded in evidence |
| P4 analyze | The warm-up exclusion had no mechanism | Query filters `phase = 'working'` |
| P5 implement | Custom exercises not re-owned at sign-in (P3); "keep this phone's" sent the wrong payload type | `claimDeviceData` and one `snapshotPayload` builder, with tests |
| Final review | The P4 spec commit (PR #76) saved SpecKit's unfilled template, though plan, research, tasks and analyze all cite FR-401–FR-412 | `specs/004-progress/spec.md` restored from those artifacts and prompt 22, with a record note; no requirement changed |

### 8.3 Open gaps (not hidden)

- **Live Supabase: connected.** The Part 2 project `repwise-claude` was restored. Its old schema
  was archived, not deleted, and the three migrations were applied. A live test passes against
  it ([P2 evidence](evidence/p2/README.md#hosted-supabase-project-december-2-2026)). A sign-up
  inside the Release build on the simulator then uploaded everything on the phone.
- **TR-05 mobility block and the TR-13 Live Activity.** Both are deferred, and written as
  deviations in the P5 spec as Principle I requires. The rest-end notification half of TR-13 is
  built.
- **T078 / SC-004.** First-time-user timing needs a tester new to the app.
- **Device-only checks.**
  - No airplane-mode run on a physical iPhone.
  - No VoiceOver pass. The labels are in code but have not been read on a device.
  - Release-build timing has not been measured.

## 9. Extra credit: quality review and ethical considerations

Our peer consulting work on the other three class projects (Restaurant App, Pharmacy App and
Finance App) is in [`EXTRA_CREDIT.md`](EXTRA_CREDIT.md). For each project it has a quality review
(prompts 3 and 4) and an analysis of ethical considerations and societal implications (prompts 1
and 2), with action items for the owning team.
