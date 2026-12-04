# CS 3365 Project 3: Spec Driven Development Report

**Course:** CS 3365, Fall 2026
**Team:** Sebastian Lopez and Diego Bonilla
**App:** Fitness and Workout Log
**Repository:** https://github.com/SebasLopez2005/SWEProject1
**Due:** December 4, 2026

## Summary

For this deliverable we rebuilt our Fitness and Workout Log app from scratch using SpecKit, starting from the stories, requirements and diagrams we made in deliverables 1 and 2. Instead of asking a model for the whole app at once like in Part 2, we split the app into five feature slices and took each one through the full SpecKit flow: specify, clarify, plan, tasks, analyze and implement. Every step went into its own pull request, so the commit history shows the default artifact that SpecKit generated and then every change we made to it.

The final state of the project is:

| Slice | Feature | Tasks done | Tests passing after the slice |
| --- | --- | --- | --- |
| P1 | Recording a workout offline (logging, routines with targets, rest timer, finish and resume) | 77 of 78 | 104 |
| P2 | Accounts and cloud sync | 32 of 32 | 148 |
| P3 | History, corrections and the exercise library | 25 of 25 | 170 |
| P4 | Progress graphs, muscle map and monthly report | 16 of 16 | 186 |
| P5 | Goals, export, bodyweight, reminders and warm up sets | 21 of 21 | 206 |

In total 171 of 172 tasks are done and 206 automated tests pass. We ran the full suite again on December 3, 2026 for this report and got 206 passed and 1 skipped (the skipped one is the live Supabase test, which only runs when it is turned on on purpose). The one open task is T078, which needs someone who has never used the app to time how long it takes them to log a workout. Every slice was checked on the iPhone 17 Pro simulator with screenshots, the app runs as a Release build without a development server, it syncs with a real hosted Supabase project, and it is set up for TestFlight builds so the demo can run on a real iPhone.

The report follows the order of the assignment: repository and tooling (section 1), constitution (section 2), specs (section 3), plans (section 4), tasks (section 5), additional artifacts (section 6), implementation and gaps (sections 7 and 8), links (section 9), and finally the extra credit (section 10).

## 1. Repository and tooling

### 1.1 Where everything is

| What | Location |
| --- | --- |
| Repository | https://github.com/SebasLopez2005/SWEProject1 |
| SpecKit app (all generated code) | [`apps/speckit`](../../apps/speckit) |
| Constitution | [`apps/speckit/.specify/memory/constitution.md`](../../apps/speckit/.specify/memory/constitution.md) |
| Specs, plans, research, data models, contracts, quickstarts and tasks | [`apps/speckit/specs`](../../apps/speckit/specs), one folder per slice (001 to 005) |
| Every prompt we gave SpecKit, word for word, with the context we added | [`docs/part3/prompts`](prompts) (25 records) |
| Simulator screenshots and test results per slice | [`docs/part3/evidence`](evidence) |
| Walkthrough slides | [`docs/part3/videos/walkthrough-slides.pdf`](videos/walkthrough-slides.pdf) |
| Design inputs from deliverables 1 and 2 | [`docs/part2/design`](../part2/design) |

### 1.2 Tooling we chose and why

* **SpecKit 1.4.5.** We used the `github/spec-kit` CLI at tag `v1.4.5` (released November 25, 2026), which was the newest release when we started. We initialized it inside `apps/speckit` with `specify init --here --integration claude --script sh`. This installed the `/speckit-*` commands as Claude Code skills in `apps/speckit/.claude/skills`, and the templates and scripts in `apps/speckit/.specify`.
* **Coding agent: Claude Code with Claude Opus 5.5.** We picked it for three reasons. First, we already used it in the Part 2 one shot rounds, so we knew how it behaves. Second, Claude Code is one of the integrations SpecKit supports directly, so the commands run as built in skills instead of copied prompts. Third, it can build the app and drive the iOS simulator, which we needed because our constitution says a UI task is only done after it is checked on the simulator.
* **App stack.** Expo SDK 58 with React Native and TypeScript, Expo Router, `expo-sqlite` on the phone, and Supabase (Auth, Postgres, row level security and RPC functions) as the backend. This stack was already decided in our Part 2 `SCOPE.md`, so the constitution fixed it and SpecKit did not reopen the decision.
* **Testing.** Vitest for the domain rules, the database layer and the sync engine. The database tests run the same SQL as the phone by using Node's built in `node:sqlite`, and the cloud SQL is tested in a real Postgres compiled to WebAssembly (PGlite).

### 1.3 What we carried over from deliverables 1 and 2

SpecKit only knows what we give it, so every prompt pointed at the design we already had:

* The 31 FW user stories with their acceptance criteria.
* The planned training requirements TR-01 to TR-13 (routines with targets, rest timer, warm ups, muscle map, reports, goals, export, bodyweight, reminders and Live Activity).
* The round 2 requirements UI-01 to UI-05, TR-06A and TR-07A (dark graphite and champagne look, Liquid Glass buttons, compact iOS layout, body figure and exercise guide).
* `SCOPE.md` and `CONTRACTS.md`, which define the sync protocol, storage rules, validation limits and presentation rules.
* The 50 indexed Mermaid diagrams (architecture, navigation, data model, classes and sequences).

The two apps from Part 2 (`apps/claude` and `apps/chatgpt`) were **not** inputs. The constitution forbids copying code from them, so the SpecKit app really was generated from the specs and not patched from an older app.

### 1.4 How we used pull requests

The assignment says the PR history is the only evidence for grading, so we set up the workflow around that:

* The first PR (#55) is SpecKit's init with nothing changed. It is the baseline every later diff is compared against.
* For each artifact, the SpecKit template was committed first and our version second, so each PR diff shows exactly what was filled in or changed.
* Every step has its own PR, numbered in order in the title (Project 3 / 01 to Project 3 / 35), and merges keep history instead of squashing.
* When implementation proved an artifact wrong, the fix to the artifact went into the same PR as the code fix. The full list of PRs is in section 9.

## 2. Constitution

The constitution is the set of rules every later SpecKit command reads and has to follow. The plan command even has a "Constitution Check" gate that has to pass before and after the design. We went through three versions after the template.

### 2.1 Version history

| Version | PR | Prompt record | What changed |
| --- | --- | --- | --- |
| Template | [#55](https://github.com/SebasLopez2005/SWEProject1/pull/55) | none | SpecKit's default file with placeholder principles, committed untouched as the baseline. |
| 1.0.0 | [#56](https://github.com/SebasLopez2005/SWEProject1/pull/56) | [01](prompts/01-constitution-v1.md) | Replaced every placeholder with six principles based on our design, plus the technology and security constraints and the PR workflow. |
| 1.1.0 | [#57](https://github.com/SebasLopez2005/SWEProject1/pull/57) | [02](prompts/02-constitution-review-v1.1.md) | A review round found eight problems. We added Principle VII and expanded Principles I, II, V and VI. |
| 1.1.1 | [#63](https://github.com/SebasLopez2005/SWEProject1/pull/63) | [08](prompts/08-constitution-v1.1.1.md) | A wording fix found by `/speckit-analyze` on P1: setup tasks could not satisfy the traceability rule as it was written. |

### 2.2 Version 1.0.0

In the first prompt we did not let SpecKit guess what the app was. We gave it the paths to every design document from deliverable 2 and told it to cite them, we listed five rules we considered non negotiable, we fixed the stack, and we made the PR workflow a rule. The context we added and why:

| Context added | Why we added it |
| --- | --- |
| Paths to the deliverable 2 design | Without them SpecKit would describe a generic workout app and the specs would drift away from our approved stories and diagrams. |
| Five non negotiables (offline durability, owner isolation, exact units and dates, fast accessible logging, verify before claiming) | These are the problems we already saw or designed against in Part 2. Writing them as principles means the plan's Constitution Check tests every design against them. |
| The fixed stack | So the plan step does not reopen technology choices the team already made. |
| PR only workflow | The assignment grades the PR history, so we made it a rule for every later step. |

The result had six principles: (I) the approved design is the baseline, (II) offline first durability, marked non negotiable, (III) owner isolation and server integrity, (IV) exact units, dates and derived numbers, (V) fast, native and accessible logging, and (VI) verified before claimed.

### 2.3 Version 1.1.0, the review round

Before writing any spec we asked the agent to review v1.0.0 against the design sources it cites and against the SpecKit templates that will read it. The point was to find contradictions, rules that cannot be tested, and rules that a template default would quietly override. It found eight problems:

| # | Problem in v1.0.0 | Change in v1.1.0 |
| --- | --- | --- |
| 1 | **Contradiction.** `SCOPE.md` (November 4) excluded rest timers and bodyweight, but TR-03 and TR-11 (November 8) require them, and the constitution cited both. | Added a source precedence order where the newest document wins, with this exact case as the example. |
| 2 | **A template default would override us.** Our Principle VI requires tests, but `tasks-template.md` says tests are optional unless they are requested. | Principle VI now says tests are requested for every feature and `/speckit-tasks` must generate them. |
| 3 | **Missing rule.** Nothing stopped the agent from copying the Part 2 apps, but the assignment says to build from scratch. | New Principle VII: no code copied from `apps/claude` or `apps/chatgpt`. |
| 4 | **No delivery order.** The spec template asks for priorities, but the constitution gave none, so each spec would invent its own. | Principle VII defines the five slices P1 to P5 and forbids starting a slice while an earlier one fails its checks. |
| 5 | **Not testable.** "Compact iOS density" had no measurable check. | Principle V now uses the UI-04 check (what must fit on screen at 100 % text on an iPhone 17 Pro). |
| 6 | **Missing contract.** The six save and upload states in `CONTRACTS.md` were not mentioned, so a spec could mix up "saved" and "uploaded". | Principle II lists the six states. |
| 7 | **Data source not pinned.** The exercise catalog revision and checksum were only implied. | Principle I pins the Free Exercise DB revision and its SHA-256. |
| 8 | **Device only features.** Live Activity and notifications cannot be confirmed on the simulator. | Principle VI says they are reported as unverified until they run on an iPhone. |

We made this a MINOR version (1.0.0 to 1.1.0) because it added a new principle and expanded others, but it did not remove or redefine any principle. We also wrote down two things we considered and decided not to change: naming the RPC functions in a principle (kept, because `CONTRACTS.md` already fixes them), and requiring both teammates to approve amendments (kept, because the course grades review history even though it slows us down).

### 2.4 Version 1.1.1, the patch from analyze

When we ran `/speckit-analyze` on P1, its only critical finding was that Principle I said every task must cite a requirement ID, but setup tasks like "create the project" or "configure lint" do not serve any single requirement. The analyze command is not allowed to change principles, so we fixed the wording ourselves in a separate PR. Story tasks still have to cite requirements, and setup tasks now cite the plan or research decision that requires them. This was a PATCH (1.1.0 to 1.1.1) because the intent, full traceability, did not change.

### 2.5 Extra content added around the constitution

* **Design documents as cited inputs.** The constitution names the exact files and requirement IDs in `docs/part2/design` instead of copying their content, so the specs trace back to the approved design.
* **Prompt records.** The constitution's workflow section requires that every prompt and the context we added are saved in `docs/part3/prompts`. This produced the 25 prompt records this report links to.
* **Evidence folders.** Principle VI requires simulator screenshots for UI checks, which produced the `docs/part3/evidence` folders for each slice.

### 2.6 Why we stopped improving it

After v1.1.1 the constitution had been tested by every SpecKit step on P1. Specify used it and showed a scope gap (warm ups TR-04 and mobility TR-05 were not in any slice). The plan's Constitution Check passed 7 of 7 before and after the design. The tasks step generated test tasks exactly because of the v1.1.0 rule. Analyze found the last wording problem, which v1.1.1 fixed. The only thing still open was where warm ups and mobility belong, and that is a scope decision for the team, not a problem with a rule. So we stopped amending and moved to implementation. Later, the P5 clarify round decided it inside that slice's spec (warm ups built, mobility deferred) without touching a principle. P2 to P5 also ran through the Constitution Check without needing any amendment, which confirmed that stopping at v1.1.1 was the right call.

## 3. Specs for each feature

We split the app into the five slices that constitution Principle VII defines, and wrote one spec per slice. Each prompt below is the exact feature description we gave to `/speckit-specify`. The prompts are copied word for word from the prompt records, so they keep their original formatting.

| Slice | Spec | Prompt | Requirements covered | Size of the spec |
| --- | --- | --- | --- | --- |
| P1 Offline workout recording | [`001 spec.md`](../../apps/speckit/specs/001-offline-workout-recording/spec.md) | [03](prompts/03-spec-p1-workout-recording.md), clarify [04](prompts/04-clarify-p1.md) | FW-01 to FW-08, FW-10, FW-11, FW-25 to FW-31, TR-01 to TR-03, BL-06 | 5 stories, 33 functional requirements, 7 success criteria |
| P2 Accounts and sync | [`002 spec.md`](../../apps/speckit/specs/002-account-sync/spec.md) | [16](prompts/16-spec-p2-account-sync.md) | FW-09, the sign in rules in `SCOPE.md`, `CONTRACTS.md` sync steps 1 to 8 | 4 stories, 20 functional requirements, 6 success criteria |
| P3 History, corrections, exercise library | [`003 spec.md`](../../apps/speckit/specs/003-history-library/spec.md) | [20](prompts/20-spec-p3-history-library.md) | FW-12 to FW-19, TR-06, TR-06A, TR-07A | 6 stories, 19 functional requirements, 6 success criteria |
| P4 Progress, muscle map, reports | [`004 spec.md`](../../apps/speckit/specs/004-progress/spec.md) | [22](prompts/22-spec-p4-progress.md) | FW-20 to FW-24, TR-07, TR-07A, TR-08 | 4 stories, 12 functional requirements, 5 success criteria |
| P5 Goals, export, bodyweight, reminders, warm ups | [`005 spec.md`](../../apps/speckit/specs/005-goals-export/spec.md) | [24](prompts/24-spec-p5.md) | TR-04, TR-09 to TR-13 | 5 stories, 13 functional requirements, 5 success criteria |

All five prompts follow the same pattern, which we settled on with P1: list every requirement ID with a one line meaning, quote the rules from `CONTRACTS.md` that the slice must not break, and say clearly what belongs to later slices.

### 3.1 P1, offline workout recording

**Full prompt** ([prompt 03](prompts/03-spec-p1-workout-recording.md)):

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

**Context added and why:**

* **Requirement IDs, each with a one line meaning.** SpecKit only sees the prompt and the constitution. The IDs keep the spec traceable to our design (Principle I) and stop it from inventing features.
* **The validation limits from `CONTRACTS.md`.** Weight from 0 to 999.9, reps from 1 to 999, names from 1 to 60 characters, and so on. Without them the spec would guess these numbers.
* **An explicit list of what belongs to later slices.** This keeps P1 small enough to build and demonstrate first, which Principle VII requires.
* **"Ready to upload later".** P1 has no sync, but Principle II requires the outbox from the very first slice, so P2 would not have to rewrite how data is stored.

**What the first generation produced.** The spec has five user stories that can each be tested on their own (ad hoc logging with resume, planned routines, rest, reuse and backdating, units and text size), 33 functional requirements that each cite their source, and seven measurable success criteria. Values the design never fixed, like the default rest time, the RIR range, the number of sets and the undo window, were listed as assumptions for the clarify round. Writing this spec is also how we noticed that TR-04 and TR-05 (warm ups and mobility) were not assigned to any slice.

**Clarify round.** Our clarify prompt was short: prioritize decisions that change the data model or the acceptance tests over wording. `/speckit-clarify` asked five questions, which is its maximum, each with a recommended answer:

| # | Question | Our answer | What changed in the spec |
| --- | --- | --- | --- |
| 1 | What should a pending planned row show pre filled? | The target, then last time's values (recommended) | FR-006 defines the prefill. |
| 2 | When accounts arrive in P2, what happens to workouts saved without an account? | **Always move them into the first account** (we did not take the recommendation, which was to ask) | New FR-013: the first account to sign in takes all device data, and later accounts never see it. |
| 3 | What happens to an unfinished workout reopened much later? | Always ask, and keep its date (recommended) | FR-014 adds Finish now and forbids automatic finishing or discarding. |
| 4 | Default rest time? | 120 seconds, editable (recommended) | FR-026 fixes 120 s, editable from 15 to 600 s. |
| 5 | Which RIR values are accepted? | Whole numbers from 0 to 5 (recommended) | FR-005 and FR-020 changed from 0 to 10 down to 0 to 5. |

Question 2 is the one that mattered most later. Because we chose to always move device data, P1 had to store records with an owner that can be reassigned exactly once, so P2 could hand them to the first account without rewriting storage. The spec quality checklist stayed at 16 of 16 items passing after the clarify round.

### 3.2 P2, accounts and sync

**Full prompt** ([prompt 16](prompts/16-spec-p2-account-sync.md)):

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

**Context added and why:**

* **`CONTRACTS.md` sync steps 1 to 8, cited by number.** We already designed the sync protocol in deliverable 2. Citing the steps stops the spec from inventing a different one.
* **P1 clarification 2.** P1 promised that device data moves into the first account, so P2 has to deliver it.
* **The six save states from Principle II.** Naming them makes the status requirement testable.
* **"Works without a cloud project."** When we wrote this spec we had no hosted Supabase project available, so the spec had to say how the slice works and is tested without one: the app says "not configured", and a development only test server exists that a release build cannot reach.

**Clarify round.** We told the agent to take the recommended answer for every question, and it recorded them in the spec under "Session 2026-12-01":

| Question | Answer |
| --- | --- |
| What does the app do with no cloud configuration? | It says "not configured". A development only test server is available for demos. |
| What happens to device data on sign out? | Sign out is blocked while changes are waiting, unless the user confirms discarding them. The phone goes back to an empty device profile. |
| Which records sync in P2? | Workouts, routines and settings. Later slices add their own record types. |
| How are conflicts on routines and settings handled? | The same way as workouts: keep this phone's version or keep the cloud's. |
| When does sync run? | In the foreground, 2 seconds after a change, on "Sync now", and retries at 5, 15 and 60 seconds. |

### 3.3 P3, history, corrections and exercise library

**Full prompt** ([prompt 20](prompts/20-spec-p3-history-library.md)):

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

**Context added and why:**

* **TR-07A in a P3 prompt.** TR-06A says the muscles are shown "on the same body figure" as the P4 muscle map, so the figure had to be built in P3, one slice early.
* **The `CONTRACTS.md` rules quoted.** Paging, the rule that a finished workout cannot lose its last set, locked exercise types and unique custom names are invariants. Quoting them keeps corrections from breaking what P1 and P2 guarantee.
* **"Sync through P2 as a new record type."** Research R15 in P2 designed the cloud table to accept new types, so P3 only needed a one line cloud migration.

**Clarify round.** Five questions with the recommended answers taken: what can be edited in a finished workout, the history page size, where the exercise photos come from, which body figure to use, and whether custom exercises sync. The answers are recorded in the spec.

### 3.4 P4, progress, muscle map and monthly report

**Full prompt** ([prompt 22](prompts/22-spec-p4-progress.md)):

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

**Context added and why:**

* **The scoring rule and the bands written into the prompt.** They are the design's own proposal. Giving them exactly stops the spec from inventing a different score that we could not explain.
* **The `CONTRACTS.md` presentation rules.** Every chart needs a text summary and a table for accessibility (Principle V).
* **"Derive everything from the same local records as history."** This way a correction or a sync automatically updates the graphs, with no cache to keep in sync.

**Clarify round:**

| Question | Answer | Why |
| --- | --- | --- |
| Where do the screens live? | The Settings tab becomes Profile | TR-07 says "in Profile", and iOS shows at most five tabs. |
| Which chart library? | Our own charts on `react-native-svg` | It was already installed for the body figure, and two simple charts do not justify a big library. |
| Muscle map periods? | 7 days (default), 30 days, custom | The design's proposal. |
| Graph periods? | 4 weeks, 12 weeks, 1 year, all time | From the design's acceptance criteria. |
| What is a milestone? | A month's heaviest set for an exercise that beats every earlier best | Easy to explain without one rep max formulas. |

**A problem we found later.** During the final review we noticed that the P4 spec commit in PR #76 had saved SpecKit's unfilled template instead of the generated spec, even though the plan, research, tasks and analyze for P4 all cite FR-401 to FR-412. We restored the spec from those artifacts and the prompt record in PR #85, with a note in the file. No requirement changed.

### 3.5 P5, goals, export, bodyweight, reminders and warm ups

**Full prompt** ([prompt 24](prompts/24-spec-p5.md)):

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

**Context added and why:**

* **The TR-04 and TR-05 question asked on purpose.** The constitution left warm ups and mobility in no slice. Asking the spec to decide settled it inside the slice, without amending a principle.
* **`CONTRACTS.md` sync step 3.** It decides which new records sync, so goals and bodyweight became new record types, while the operating system's notification ids stay on the phone.
* **The details of every TR item,** for example the "225 lb x 5" goal example, so the acceptance scenarios could be checked against the design's own numbers.

**Clarify round:**

| Question | Answer | Why |
| --- | --- | --- |
| Where do TR-04 and TR-05 go? | Warm up sets (TR-04) are built in P5. The mobility block (TR-05) is deferred as a gap. | Warm ups change what counts as a working set, which P4 and goals depend on. Mobility needs its own content and timer screen, and nothing depends on it. |
| Live Activity? | Deferred as a gap. The rest end notification is built. | It needs a native widget extension, and the countdown already survives locking the phone. |
| How are files shared? | UTF-8 CSV files in the cache folder, sent through the iOS share sheet | Nothing leaves the phone unless the user chooses to share it. |
| What syncs? | Goals and bodyweight as new record types, the target and reminder preferences inside settings, notification ids stay on the device | `CONTRACTS.md` sync step 3. |
| Reminder text? | Five original messages that rotate by weekday | TR-12. |

The two deferred items are written in the spec as deviations with their reasons, which is what Principle I requires.

## 4. Plans

Every plan has to pass the Constitution Check for all seven principles before and after the design. Any violation must be justified in a "Complexity Tracking" table.

| Slice | Plan | Prompt | Constitution Check | Research decisions |
| --- | --- | --- | --- | --- |
| P1 | [`plan.md`](../../apps/speckit/specs/001-offline-workout-recording/plan.md) | [05](prompts/05-plan-p1.md) | 7 of 7 before and after design | R1 to R13 |
| P2 | [`plan.md`](../../apps/speckit/specs/002-account-sync/plan.md) | [17](prompts/17-plan-p2.md) | 7 of 7 | R14 to R23 |
| P3 | [`plan.md`](../../apps/speckit/specs/003-history-library/plan.md) | [20](prompts/20-spec-p3-history-library.md) | 7 of 7 | R24 to R30 |
| P4 | [`plan.md`](../../apps/speckit/specs/004-progress/plan.md) | [22](prompts/22-spec-p4-progress.md) | 7 of 7 | R31 to R36 |
| P5 | [`plan.md`](../../apps/speckit/specs/005-goals-export/plan.md) | [24](prompts/24-spec-p5.md) | 7 of 7, with one Complexity Tracking entry | R37 to R44 |

### 4.1 P1 plan

**Full prompt** ([prompt 05](prompts/05-plan-p1.md)):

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

**Context added and why:**

* **"Check current package versions".** Guessing versions would make the plan out of date from day one, so the agent checked npm. Expo 58.1.0 was the stable release and 59 was only a canary.
* **`CONTRACTS.md` and the two data model diagrams.** They already define the transaction, outbox, validation and ownership rules, so the plan only had to reduce them to what P1 needs instead of inventing new ones.
* **Same SQL in tests.** Without this line the plan would mock the database, and the durability rule could not be tested automatically.
* **Clarification 2.** It changes storage right away: every record gets an owner that can be reassigned once.
* **The lag lesson from Part 2 (UI-05).** Our Part 2 apps reloaded every screen on every change and felt slow. This line led to scoped change events (research R9).

**What the plan decided.** One Expo SDK 58 project in `apps/speckit` with four layers: routes, pure domain rules, a data layer behind a `SqlDriver` interface, and a small UI kit. The main choices were:

* **Same SQL in the app and in the tests.** The data layer runs on `expo-sqlite` on the phone and on `node:sqlite` in Vitest, so durability is tested for real (Principle VI).
* **Outbox from day one.** Every confirmed change also writes an immutable snapshot that matches a JSON Schema, so P2 only had to add an uploader.
* **Exact weights.** Stored as integer tenths in the unit the user typed and only converted for display (Principle IV), so switching units never changes a stored value.
* **No lag.** Each screen listens only to the change scopes it shows, instead of reloading everything.
* **Verified before relying on them.** The agent unpacked the published `expo-sqlite` and `expo-crypto` packages to confirm the two APIs the plan depends on actually exist, and ran `node:sqlite` to confirm the test adapter would work.

The raw template from `setup-plan.sh` was committed separately, so the PR diff shows everything the plan filled in.

**Changes made to the plan during implementation.** On iOS 26 the native large titles need a navigation stack inside each tab, so the routes became one folder per tab with its own layout, and a root `index.tsx` redirect was added because the app opened on "Unmatched Route". Both changes were written into `plan.md` in the PR that found them.

### 4.2 P2 plan

**Full prompt** ([prompt 17](prompts/17-plan-p2.md)):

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

**Context added and why:**

* **"Follow Expo's current Supabase guide".** How Supabase stores its session on React Native changes often. The agent read the current guide and found the recommended `expo-sqlite/localStorage` storage and that no URL polyfill is needed anymore (R14).
* **"Reuse the P1 outbox".** P1 promised its outbox would be uploadable as it is, and the plan had to keep that promise.
* **The server rules from `CONTRACTS.md`.** Default deny, revoked writes and `SECURITY DEFINER` with a fixed `search_path`. Citing them keeps the RPC function from weakening them.
* **"Testable locally".** With no live project at the time, the SQL had to be testable on our machines. Research R22 chose PGlite (real Postgres in WebAssembly) for the SQL, and a TypeScript fake server for engine tests and demos.

**What the plan decided:**

* **One cloud table of record snapshots** instead of one table per entity (R15), so later slices add record types without server changes. This paid off: P3 and P5 each needed only a tiny cloud migration.
* **One owner checked write function,** `apply_mutation`, and a paged change feed, `pull_changes`, read through row level security (R16, R17).
* **Coalescing the upload queue** to the newest snapshot of each record (R19). A 20 set workout writes about 25 snapshots, but only the latest one needs to be sent.
* **Failure classes with bounded retries** (R21): network, authentication and server errors are handled differently.
* **Changed during implementation:** R23 was added when we found that cascade deletes never ran inside device transactions (see section 8).

### 4.3 P3, P4 and P5 plans

For P3, P4 and P5 we ran specify, clarify, plan, tasks and analyze in one session per slice. The plan step did not get a separate prompt. Its input was the slice's spec with its clarifications, plus the constitution and the existing code, and each run is recorded in the same prompt file as the spec. Each plan still had to fill the Constitution Check before and after design, produce its research decisions, and we reviewed the result in the slice's PR.

**P3 plan** ([prompt 20](prompts/20-spec-p3-history-library.md), research R24 to R30):

* Two new tabs, History and Library, giving five tabs, which is the iOS maximum before "More".
* Editing a finished workout reuses the same components as an active workout, so both follow one set of rules. The only differences are that no rest timer starts and there is no undo.
* Keyset paging on the existing database index, 30 workouts per page, so equal dates never skip or repeat rows.
* Custom exercises live in the same table as the catalog, with ownership columns.
* Exercise photos come from the pinned catalog revision, and the body figure uses the open source `react-native-body-highlighter` package with a table that maps catalog muscles to figure regions.
* Constitution Check 7 of 7. Under Principle VII we noted that the Part 2 Repwise app used the same open source figure package. That is a shared dependency, not copied code.

**P4 plan** ([prompt 22](prompts/22-spec-p4-progress.md), research R31 to R36):

* Read only: no new table, no new sync type and no cloud migration.
* A point on the graph is one workout, summed in the display unit from unrounded values (Principle IV).
* Our own SVG charts instead of a chart library that would bring in Skia and Reanimated for just two charts.
* The design's muscle scoring kept unchanged, weeks starting on Monday, and the Settings tab renamed Profile.
* **Changed by analyze:** the warm up exclusion had no mechanism yet, so the query filters only working sets (`phase = 'working'`).

**P5 plan** ([prompt 24](prompts/24-spec-p5.md), research R37 to R44):

* Goals are evaluated from the best qualifying working set.
* Goals and bodyweight sync as new record types, which only needed a two row cloud migration.
* CSV export is written to the cache folder and shared through the iOS share sheet.
* One notification scheduler owns every operating system request id, so changing a reminder replaces it instead of creating duplicates.
* Warm ups are a `warmup` phase on the existing set table.
* **The only Complexity Tracking entry in any plan:** SQLite cannot change a CHECK constraint, so migration v6 has to rebuild the set table. We accepted that because a separate warm up table would split every set query in two.

## 5. Tasks

| Slice | Tasks file | Prompt | Size |
| --- | --- | --- | --- |
| P1 | [`tasks.md`](../../apps/speckit/specs/001-offline-workout-recording/tasks.md) | [06](prompts/06-tasks-p1.md), analyze [07](prompts/07-analyze-p1.md) | 77 generated, 78 after analyze, in 8 phases. 16 test writing tasks, 40 that can run in parallel. |
| P2 | [`tasks.md`](../../apps/speckit/specs/002-account-sync/tasks.md) | [18](prompts/18-tasks-analyze-p2.md) | 32 tasks (T101 to T132) in 7 phases, 12 of them write tests |
| P3 | [`tasks.md`](../../apps/speckit/specs/003-history-library/tasks.md) | [20](prompts/20-spec-p3-history-library.md) | 25 tasks (T201 to T225), 7 of them write tests |
| P4 | [`tasks.md`](../../apps/speckit/specs/004-progress/tasks.md) | [22](prompts/22-spec-p4-progress.md) | 16 tasks (T301 to T316) |
| P5 | [`tasks.md`](../../apps/speckit/specs/005-goals-export/tasks.md) | [24](prompts/24-spec-p5.md) | 21 tasks (T401 to T421) |

### 5.1 The tasks prompts

**P1** ([prompt 06](prompts/06-tasks-p1.md)):

```text
/speckit-tasks
Tests are requested (constitution v1.1.0 Principle VI): write domain and repository test tasks
first in every story. Keep user stories in the spec's priority order and add a simulator
check task at the end of each story using the matching quickstart scenario. Size tasks so two
people can split them after the foundation is in place.
```

The first line is the important one. The tasks skill and its template default to **no** test tasks unless the user asks for them. This is exactly the override that the v1.1.0 review predicted (finding 2), and without this line the generated list would have had no tests at all. We also asked for a simulator check at the end of each story so every story ends with evidence, and for task sizes that let the two of us split the work after the foundation.

**P2** ([prompt 18](prompts/18-tasks-analyze-p2.md)):

```text
/speckit-tasks
Tests are requested (Constitution VI): cloud SQL tests in PGlite and sync engine tests must come
first in each phase and fail before implementation. Continue task IDs after P1 (T101+). Setup
tasks cite the plan or research decision; story tasks cite FR/SC IDs.
```

For P2 we also asked for task numbers to continue after P1 (T101 and up), so every task ID is unique across the whole project and the citations in commits and evidence never get confused.

### 5.2 Sample of the generated tasks

The full lists are long, so here is a sample from every slice, picked to show one task of each type: setup, foundation, a test written first, a story task and a verification task. The text is taken from the tasks files (shortened with "..." where the line was long).

**P1:**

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
Verification T043 [US1]     Run quickstart scenarios 2-4 on the iPhone 17 Pro simulator in
                            airplane mode; save screenshots
Polish       T073 [P]       Development-only generator of 30 finished workouts, gated behind __DEV__
```

**P2 to P5:**

```text
P2 Foundational T104            Write the cloud migration supabase/migrations/20261201000000_p2_sync.sql:
                                tables, indexes, RLS, revoked writes, apply_mutation, pull_changes
                                (data-model.md cloud section, research R15-R17)
P2 Test first   T112 [P] [US1]  Write tests/sync/push.test.ts, failing first: two device workouts upload
                                after the claim; the queue ends empty; ... coalescing sends one snapshot
                                per aggregate (FR-207, R19)
P2 Verification T131            Run typecheck, lint and all tests; run quickstart scenarios 1-6 on the
                                simulator with the dev test server; ... time "Waiting to upload" and
                                "Uploaded" against SC-206
P3 Test first   T212 [P] [US3]  tests/repository/corrections.test.ts: edit a set on a finished workout
                                (validation, no rest started); ... the last done set or entry is refused
                                with LAST_SET; date change rejects the future ...
P3 Test first   T221 [P] [US6]  tests/domain/muscles.test.ts: every catalog muscle maps to a figure slug
                                or the text list (research R29)
P4 Foundational T302 [P]        src/domain/progress.ts skeleton: types, periodRange, weekStart,
                                entryValue with tests for periods and Monday weeks (R31, R34)
P4 Story        T312 [US3]      /settings/muscles: 7 days, 30 days, custom range; shaded figure ...;
                                tap a region for contributions (FR-406 to FR-408)
P5 Test first   T406 [P] [US1]  tests/domain/goals.test.ts: TR-09 example, ties, deadline passed,
                                warm-ups ignored (SC-501)
P5 Story        T416 [US4]      src/domain/reminders.ts messages, src/notifications/scheduler.ts,
                                root-layout listener that opens Train (FR-509, FR-510)
P5 Test first   T418 [P] [US5]  tests/repository/warmup.test.ts: no rest, excluded from summary,
                                history counts, "Last time", P4 and goals (SC-505)
```

Every task names the requirement, success criterion or research decision it serves, every story starts with tests that have to fail first, and every slice ends with a verification task that runs the quickstart scenarios on the simulator.

### 5.3 What we changed after generation

**P1 coverage check.** After `/speckit-tasks` generated the 77 tasks we checked them against the spec:

| Check | First result | Fix |
| --- | --- | --- |
| Task format and sequential IDs | 77 of 77 valid | None needed |
| Every functional requirement cited by a task | 8 of 33 were only implied | Cited explicitly on the tasks that implement them |
| Constrained data model fields cited | 11 not cited | Cited the 7 that have real constraints (outbox fields, revision, owner kind and others) |
| Wrong citations | Routine delete cited FR-028 | Changed to FR-019 |

**P1 analyze round.** `/speckit-analyze` is read only: it reports problems across the spec, plan, tasks and data model, and only edits after we approve. It found 1 critical, 1 high, 3 medium and 4 low findings. We approved fixes for the critical, high and medium ones:

| ID | Severity | Finding | Fix |
| --- | --- | --- | --- |
| C1 | Critical | 26 of 77 tasks cited no requirement, which Principle I forbids | Each of the 26 tasks now cites its requirement, success criterion or research decision. The constitution wording was fixed in v1.1.1. |
| H1 | High | The tab layout used screens that were only created in later stories, so the first story could not build alone | T025 now creates placeholder screens that later tasks replace. |
| M1 | Medium | The spec said undo lasts "at least 5 seconds" but the data model said it is cleared by the next change | Both now say undo lasts until the next change or leaving the screen. |
| M2 | Medium | Success criterion SC-004 (first time user timing) had no task | New task T078. |
| M3 | Medium | SC-001 and SC-006 were only covered through scenario numbers | Cited on T043 and T072. |

We left the four low findings (an unused package, two files missing from the plan's tree, a fallback written in research instead of the task, and "template" versus "routine" wording) because they did not affect the build. After the fixes, all 33 requirements and all 7 success criteria map to a task, and all 78 tasks cite a source.

**Analyze for P2 to P5.** Each later slice ran the same coverage check:

* **P2:** two gaps. FR-204 (a known account opens offline) had no task, so T117 now covers it. SC-206 (how fast the "waiting" and "uploaded" labels appear) had no task, so T131 now times it.
* **P3:** SC-305 (the exercise guide works offline) had no task, so T224 now cites it.
* **P4:** two issues, including the missing warm up exclusion mentioned in section 4.3. Both were fixed in the same PR.
* **P5:** two issues, both fixed in the same PR.

No slice after P1 needed a constitution amendment.

## 6. Additional artifacts

Besides the spec, plan and tasks, `/speckit-plan` produced a research file, a data model, contracts, a quickstart and a checklist for each slice. We kept all of them and edited them whenever implementation proved them wrong.

### 6.1 P1 research: 13 decisions with their reasons and rejected alternatives

| # | Decision | Why it matters | Changed during implementation? |
| --- | --- | --- | --- |
| R1 | Expo SDK 58, React Native 0.88, React 19.3, Expo Router native tabs | Current stable versions, checked on npm instead of assumed | **Yes.** An npm peer conflict (react 19.3.0 against a 19.3.1 peer) was solved with `legacy-peer-deps` and written into R1. |
| R2 | `expo-sqlite`, WAL mode, one exclusive transaction per change | A confirmed set is never half written (Principle II) | No |
| R3 | A `SqlDriver` interface with a `node:sqlite` adapter for tests | Tests run the phone's SQL, so durability is tested and not mocked | No |
| R4 | UUID v4 for records, UUID v5 for catalog exercises from a fixed namespace | Exercise IDs stay the same if the catalog is rebuilt | No |
| R5 | `owner_id = device` plus an outbox of immutable snapshots | P2 can upload without rewriting storage | No |
| R6 | Pinned Free Exercise DB revision, SHA-256 check, a rule that picks each exercise's logging type | Works offline on first launch with known data | **Yes.** The rule sent Olympic lifts like "Hang Clean" to timed sets. We fixed the rule and recorded the final counts: 650 weight and reps, 102 reps only, 124 timed (876 total). |
| R7 | Weights as integer tenths of the entered unit, converted only for display | No rounding drift when switching units (SC-007) | No |
| R8 | Rest stored as a deadline while running, or remaining time while paused | The countdown survives a force quit | **Yes.** An ad hoc workout cannot know whether another set remains, so rest now starts after every ad hoc set. |
| R9 | Scoped change events: screens reload only their scope, and only when visible | Fixes the lag of the Part 2 apps | No. Measured at 41 to 64 ms per set. |
| R10 | Text scale inside the app from 100 % to 200 % | Larger text with a predictable layout (FW-29) | Partly. The 200 % pass produced new layout rules. |
| R11 | Dark theme, Liquid Glass with a solid fallback | Native iOS 26 look | No |
| R12 | Vitest for domain and data layer, simulator for UI, device only checks marked unverified | Principle VI | No |
| R13 | A day stepper inside the app for earlier dates | **Added during implementation.** Avoided a new native date picker and makes future dates impossible to pick. | New |

### 6.2 P1 data model

* **Tables:** `profile`, `settings`, `exercise` (the catalog, read only in P1), `workout`, `entry`, `set_row`, `routine` with `routine_item`, `device_state` (never synced: the rest countdown and the undo snapshot) and `outbox`.
* **Main rules:** only one active workout per owner, enforced by a partial unique index; loads are integer tenths plus a unit; workout dates are `YYYY-MM-DD` strings so a timezone change never moves them; a routine is copied into the workout when it starts, so editing the routine later never changes past workouts.
* **State machines:** a workout goes from active to finished or discarded; a set row goes from pending to done or skipped, with undo; rest goes from none to running, can switch between running and paused, and ends as done.
* **Changed during implementation:** an undone planned row keeps its last values as a draft, and the undo rule was made consistent with the spec during the analyze round.

### 6.3 P1 contracts, quickstart and checklist

| File | What it contains | How we used it |
| --- | --- | --- |
| [`contracts/repository.md`](../../apps/speckit/specs/001-offline-workout-recording/contracts/repository.md) | Every read and write of the data layer, its errors and the change scopes it emits | The data layer API was built to match this table. |
| [`contracts/outbox-operation.schema.json`](../../apps/speckit/specs/001-offline-workout-recording/contracts/outbox-operation.schema.json) | JSON Schema for one pending change | The tests check every outbox entry against it with `ajv`. |
| [`contracts/screens.md`](../../apps/speckit/specs/001-offline-workout-recording/contracts/screens.md) | Route map, set row layout and the save state label | Guided the screens, including the text wrapping rule at 150 %. |
| [`quickstart.md`](../../apps/speckit/specs/001-offline-workout-recording/quickstart.md) | Setup, automated checks and ten simulator scenarios mapped to the success criteria | Each story's last task runs its scenarios. The results and 45 screenshots are in [`evidence/p1`](evidence/p1/README.md). |
| [`checklists/requirements.md`](../../apps/speckit/specs/001-offline-workout-recording/checklists/requirements.md) | SpecKit's spec quality checklist | 16 of 16 items passing before planning. Implementation only starts when this gate passes. |

### 6.4 Artifacts for P2 to P5

| Slice | Research | Data model | Contracts | Quickstart |
| --- | --- | --- | --- | --- |
| P2 | R14 to R23: Supabase client setup, one snapshot table, the mutation function, the paged feed with row level security, phone side sync tables, coalescing, owner switching, failure classes, testing without a live project, and R23 (foreign keys in device transactions, added during implementation) | SQLite v2 (`sync_record`, `sync_conflict`, `sync_state`), the derived status of a record, the cloud tables and their access rules, and the state transitions of one record | [`sync-gateway.md`](../../apps/speckit/specs/002-account-sync/contracts/sync-gateway.md): the interface that both the real Supabase gateway and the fake test server implement, and the sync algorithm | Three ways to run (real project, local stack, development test server) and six scenarios |
| P3 | R24 to R30: navigation, editing with the same components, paging and filters, custom exercises, photos, body figure, keeping history and "Last time" consistent | SQLite v4 (ownership columns on exercises, normalised names, body figure setting) and the derived views | [`repository-p3.md`](../../apps/speckit/specs/003-history-library/contracts/repository-p3.md), [`screens-p3.md`](../../apps/speckit/specs/003-history-library/contracts/screens-p3.md) | Eight scenarios, including 200 % text |
| P4 | R31 to R36: what a graph point means and how units mix, charts, muscle scoring, weeks and months, where the screens live, refresh | No schema change, only one query (`loadProgressWorkouts`) and pure functions in `src/domain/progress.ts` | [`screens-p4.md`](../../apps/speckit/specs/004-progress/contracts/screens-p4.md) | Nine scenarios |
| P5 | R37 to R44: goal evaluation, sync for new records, bodyweight, export, reminder scheduling, rest end alert, warm up sets, and the deferred items | SQLite v6 (`goal`, `bodyweight`, new settings columns, the set table rebuilt with a warm up phase) and the new payloads | [`screens-p5.md`](../../apps/speckit/specs/005-goals-export/contracts/screens-p5.md) | Eight scenarios |

Two P2 decisions are worth explaining a bit more because they shaped the rest of the project:

* **Testing without a live project (R22).** When P2 was built we had no hosted Supabase project, so the cloud migration runs inside PGlite, a real Postgres compiled to WebAssembly, during the normal test run. The tests call `apply_mutation` and `pull_changes` as two different users and check isolation, receipts, revisions and conflicts. A contract test runs the same cases against the fake server and the PGlite one and expects identical results. That is why the app worked the first time when we later connected the real project.
* **One snapshot table (R15).** Because the cloud stores whole record snapshots by type, adding custom exercises in P3 and goals and bodyweight in P5 was just inserting rows into a list of allowed types.

## 7. Implementation

We built each slice with `/speckit-implement`, one story or one slice per PR, with tests written first and a simulator check at the end. The prompt for each run is in the prompt records.

| Slice | Tasks | Prompt and evidence | Result |
| --- | --- | --- | --- |
| P1 setup and foundation | T001 to T026 | [09](prompts/09-implement-p1-foundation.md), [evidence](evidence/p1/README.md) | 26 of 78 done, 29 tests. The app opens offline to the unit choice and then the tabs. |
| P1 story 1, ad hoc logging | T027 to T043 | [10](prompts/10-implement-p1-us1.md) | 43 of 78, 58 tests. Logging, resume after a force quit, undo, summary and previous performance checked on the simulator. |
| P1 story 2, routines | T044 to T053 | [11](prompts/11-implement-p1-us2.md) | 53 of 78, 71 tests. Routines with targets, planned workouts, skip and confirmed finish. |
| P1 story 3, rest | T054 to T060 | [12](prompts/12-implement-p1-us3.md) | 60 of 78, 85 tests. The countdown survives a force quit; pause, add 30 s, resume and skip work. |
| P1 story 4, reuse and catch up | T061 to T065 | [13](prompts/13-implement-p1-us4.md) | 65 of 78, 92 tests. Save as routine, Finish now and logging on an earlier date. |
| P1 story 5, units and text | T066 to T072 | [14](prompts/14-implement-p1-us5.md) | 72 of 78, 101 tests. kg and lb, convert or keep, settings and 200 % text. |
| P1 polish | T073 to T077 | [15](prompts/15-implement-p1-polish.md) | 77 of 78, 104 tests. Logging a set takes 41 to 64 ms with 30 workouts saved, and story 1 works in a Release build. T078 stays open. |
| P2 accounts and sync | T101 to T132 | [19](prompts/19-implement-p2.md), [evidence](evidence/p2/README.md) | 32 of 32, 148 tests. Cloud SQL tested in Postgres, six sync scenarios on the simulator. |
| P3 history and library | T201 to T225 | [21](prompts/21-implement-p3.md), [evidence](evidence/p3/README.md) | 25 of 25, 170 tests. History, corrections, custom exercises, exercise guides and the body figure, including at 200 % text. |
| P4 progress | T301 to T316 | [23](prompts/23-implement-p4.md), [evidence](evidence/p4/README.md) | 16 of 16, 186 tests. Graphs, muscle map and monthly report, checked against numbers we calculated by hand. |
| P5 goals and more | T401 to T421 | [25](prompts/25-implement-p5.md), [evidence](evidence/p5/README.md) | 21 of 21, 206 tests. Goals, bodyweight, CSV export, reminders, the rest end alert and warm up sets, with a real permission prompt and notification. |

**Connecting the real backend.** After P5 we connected a hosted Supabase project (PR #80). We reused our Part 2 project, restored it on the free plan, moved the old Part 2 tables into an archive schema instead of deleting them, and applied our three migrations unchanged. A live test checks sign up, duplicates, conflicts, rejected types, the change feed, that one user can never see another user's data, and that direct inserts and anonymous calls are refused. Then we created an account inside the Release build on the simulator (PR #82), and the hosted database ended up with exactly the 30 workouts that were on the phone, plus the settings, custom exercise, goal and bodyweight records. The full steps are in the [P2 evidence](evidence/p2/README.md#hosted-supabase-project-december-2-2026).

**Running it on a real iPhone.** PR #87 set up the EAS project and a production build profile for TestFlight, so the demo can show the app running on a real iPhone instead of the simulator.

**Rest end notification on the real iPhone.** In the demo video the "Rest is over" notification did not appear, because the iPhone we recorded with was in Do Not Disturb mode, which silences notifications. To confirm that the feature works on a real device and not only on the simulator, we ran the rest timer again on the same iPhone with Do Not Disturb turned off and took the screenshot below. The app's notification arrives when the rest countdown ends, with the title "Rest is over" and the message "Time for your next set." This is the rest end alert half of TR-13 (P5 research R42).

| iPhone 17 Pro simulator (P5 evidence) | Real iPhone running the TestFlight build |
| --- | --- |
| ![Rest is over notification on the simulator](evidence/p5/11-rest-over-notification.png) | ![Rest is over notification on a real iPhone](evidence/p5/16-iphone-rest-over-notification.jpg) |

## 8. Gaps found and how we adjusted the artifacts

The rule we followed (from the constitution's workflow section) is that when building something proves an artifact wrong, we fix the artifact in the same PR, not only the code. These are the gaps we hit.

### 8.1 Gaps found while building P1

| Found in | Gap | Artifact we changed |
| --- | --- | --- |
| Analyze | Principle I could not be met by setup tasks | Constitution v1.1.1 |
| Analyze | The first story could not build without the later tabs | `tasks.md`: T025 creates placeholder tabs |
| Analyze | SC-004 had no task | `tasks.md`: T078 added |
| T001 | npm peer dependency conflict | Research R1 and `.npmrc` |
| T005 | The catalog rule put hang cleans and a plank variant in the wrong logging type | Research R6, with a fixed rule and an override |
| T041 | Native large titles do not show inside plain tabs | `plan.md` structure: one stack per tab |
| T041 | The app opened on "Unmatched Route" | `index.tsx` redirect, recorded in `plan.md` |
| Story 2 | Undoing a planned row lost its values | Undo rule in `data-model.md` |
| Story 3 | "Another working set remains" means nothing in an ad hoc workout | Research R8 |
| Story 4 | The plan had no date picker | Research R13 (day stepper) |
| Story 5 | At 200 % the text size picker wrapped and some screens clipped | Fixes in T071, recorded in prompt 14 |
| Polish | Some number fields and segments were smaller than 44 pt | Fixes in T075 |

### 8.2 Gaps found while building P2 to P5

| Found in | Gap | Adjustment |
| --- | --- | --- |
| P2 sync run | Cascade deletes never ran inside device transactions, since P1. Each `expo-sqlite` transaction opens a new connection and foreign keys are a per connection setting, while our Node test driver always had them on, so tests could not catch it. | The driver now turns foreign keys on for its own transaction connection, migration v3 removes old orphan rows, and research R23 records the finding. |
| P2 sync run | Every new phone signing in produced a pointless settings conflict | Only a brand new account takes the phone's settings |
| P3 simulator | A development database stuck at version 4 refused exercise operations | Migration v5 and a regression test that builds the broken state |
| P3 simulator | Deleting a finished workout promised an undo that does not exist, and the body figure setting was missing | Fixed in the same PR and recorded in the evidence |
| P4 analyze | The warm up exclusion had no mechanism | The progress query only reads working sets |
| P5 implement | Custom exercises were not moved to the account at sign in (a P3 bug), and "Keep this phone's" sent the wrong payload type for exercise conflicts (a P2 and P3 bug) | `claimDeviceData` moves them, and one `snapshotPayload` builder is used for every record type, both with tests |
| P5 implement | A warm up was counted as a working set in the summary, and a workout with only warm ups could be finished | Both now count working sets only, with a test |
| Final review | The P4 spec commit (PR #76) saved the unfilled template | `004-progress/spec.md` restored from the plan, research, tasks and prompt 22 in PR #85, with no requirement changed |

### 8.3 What is still open

We prefer to list these honestly instead of hiding them, which is also what Principle VI requires:

* **T078 and SC-004.** Timing how long a first time user takes to log a workout needs a tester who has never seen the app.
* **TR-05 mobility block and the TR-13 Live Activity.** Both were deferred in the P5 clarify round and written in the P5 spec as deviations. The rest end notification half of TR-13 is built and works. It was confirmed on a real iPhone (section 7), even though it did not show in the demo video because the phone was in Do Not Disturb mode.
* **Checks that need a physical phone.** The rest end notification has now been confirmed on a real iPhone, which Principle VI asked for. Still missing: no full airplane mode run on a physical iPhone, no VoiceOver pass (the labels are in the code but have not been listened to on a device), and Release build timing has not been measured on a device.

## 9. Links

### 9.1 Products

| What | Link |
| --- | --- |
| Repository | https://github.com/SebasLopez2005/SWEProject1 |
| SpecKit app and how to run it | [`apps/speckit/README.md`](../../apps/speckit/README.md) |
| Walkthrough video (up to 10 minutes) | https://www.youtube.com/watch?v=9YArjEagOR8 |
| Demo video (up to 10 minutes) | https://www.youtube.com/watch?v=gnTwQ2ShGW8 |
| Walkthrough slides (28 slides, presented in the walkthrough video) | [`videos/walkthrough-slides.pdf`](videos/walkthrough-slides.pdf) |
| Prompt records | [`prompts/`](prompts) |
| Evidence | [P1](evidence/p1/README.md), [P2](evidence/p2/README.md), [P3](evidence/p3/README.md), [P4](evidence/p4/README.md), [P5](evidence/p5/README.md) |
| Design inputs from deliverables 1 and 2 | [`docs/part2/design`](../part2/design) |

### 9.2 Pull requests

Every SpecKit step and every change to an artifact went through its own pull request, merged in this order:

| PR | Step |
| --- | --- |
| [#55](https://github.com/SebasLopez2005/SWEProject1/pull/55) | SpecKit 1.4.5 init with unmodified defaults (the baseline for every diff) |
| [#56](https://github.com/SebasLopez2005/SWEProject1/pull/56) | Constitution v1.0.0 |
| [#57](https://github.com/SebasLopez2005/SWEProject1/pull/57) | Constitution v1.1.0, review round |
| [#58](https://github.com/SebasLopez2005/SWEProject1/pull/58) | Spec 001, P1 offline workout recording |
| [#59](https://github.com/SebasLopez2005/SWEProject1/pull/59) | Clarify spec 001 |
| [#60](https://github.com/SebasLopez2005/SWEProject1/pull/60) | Plan 001 with research, data model, contracts and quickstart |
| [#61](https://github.com/SebasLopez2005/SWEProject1/pull/61) | Tasks 001, 77 tasks |
| [#62](https://github.com/SebasLopez2005/SWEProject1/pull/62) | Analyze 001 and remediation |
| [#63](https://github.com/SebasLopez2005/SWEProject1/pull/63) | Constitution v1.1.1 |
| [#64](https://github.com/SebasLopez2005/SWEProject1/pull/64) | Implement P1 setup and foundation (T001 to T026) |
| [#65](https://github.com/SebasLopez2005/SWEProject1/pull/65) | Implement P1 story 1, offline ad hoc logging (T027 to T043) |
| [#66](https://github.com/SebasLopez2005/SWEProject1/pull/66) | Implement P1 story 2, planned routines (T044 to T053) |
| [#67](https://github.com/SebasLopez2005/SWEProject1/pull/67) | Implement P1 story 3, rest between sets (T054 to T060) |
| [#68](https://github.com/SebasLopez2005/SWEProject1/pull/68) | Implement P1 story 4, reuse a session and catch up (T061 to T065) |
| [#69](https://github.com/SebasLopez2005/SWEProject1/pull/69) | Implement P1 story 5, units and readable text (T066 to T072) |
| [#70](https://github.com/SebasLopez2005/SWEProject1/pull/70) | Implement P1 polish (T073 to T077) |
| [#71](https://github.com/SebasLopez2005/SWEProject1/pull/71) | Report update after P1 |
| [#72](https://github.com/SebasLopez2005/SWEProject1/pull/72) | Spec, clarify, plan, tasks and analyze for P2 accounts and sync |
| [#73](https://github.com/SebasLopez2005/SWEProject1/pull/73) | Implement P2 (T101 to T132) |
| [#74](https://github.com/SebasLopez2005/SWEProject1/pull/74) | Spec, clarify, plan, tasks and analyze for P3 history and library |
| [#75](https://github.com/SebasLopez2005/SWEProject1/pull/75) | Implement P3 (T201 to T225) |
| [#76](https://github.com/SebasLopez2005/SWEProject1/pull/76) | Spec, clarify, plan, tasks and analyze for P4 progress |
| [#77](https://github.com/SebasLopez2005/SWEProject1/pull/77) | Implement P4 (T301 to T316) |
| [#78](https://github.com/SebasLopez2005/SWEProject1/pull/78) | Spec, clarify, plan, tasks and analyze for P5 goals, export, bodyweight and reminders |
| [#79](https://github.com/SebasLopez2005/SWEProject1/pull/79) | Implement P5 (T401 to T421) and report update |
| [#80](https://github.com/SebasLopez2005/SWEProject1/pull/80) | Connect the hosted Supabase project and test it live |
| [#81](https://github.com/SebasLopez2005/SWEProject1/pull/81) | List PR #80 in the report |
| [#82](https://github.com/SebasLopez2005/SWEProject1/pull/82) | Sign up inside the app against the hosted Supabase project |
| [#84](https://github.com/SebasLopez2005/SWEProject1/pull/84) | Extra credit: peer quality review and ethical considerations |
| [#85](https://github.com/SebasLopez2005/SWEProject1/pull/85) | Restore the P4 spec, which was committed as the blank template |
| [#86](https://github.com/SebasLopez2005/SWEProject1/pull/86) | Full P2 to P5 spec prompts and plan explanations in the report |
| [#87](https://github.com/SebasLopez2005/SWEProject1/pull/87) | EAS setup for a TestFlight build |
| [#91](https://github.com/SebasLopez2005/SWEProject1/pull/91) | Walkthrough slides added to the repository |

## 10. Extra credit: quality review and ethical considerations

This section is also kept as its own file, [`EXTRA_CREDIT.md`](EXTRA_CREDIT.md), which was added in PR #84.

### 10.1 Introduction

In this section we act as consultants for the three other projects in the class: the Restaurant App, the Pharmacy App (Pharmafind) and the Finance App. During the in class peer consulting rotation we visited each team, went through the four prompts with them, and took notes on the risks we saw and the suggestions we gave. This section is based on those notes.

For each project we include two parts:

* **Quality review:** prompts 3 and 4 (reviews and inspections, and testing strategy), plus anything we noticed from a code quality point of view. This is based on Chapter 24 (quality management) and Chapter 8 (software testing) of Sommerville.
* **Ethical considerations and societal implications:** prompts 1 and 2 (data and privacy, and harm and fairness). This is based on Chapter 1 (the ACM/IEEE-CS Software Engineering Code of Ethics), Chapter 13 (security engineering) and Chapters 3 and 10.

For every consideration we explain what we found, and then give action items that say what the team should change, why it matters, and how they could do it. We tried to keep every suggestion specific to each project and not generic.

### 10.2 Restaurant App

The Restaurant App lets customers place food orders and follow them until they pick them up. Most personal information and the payment happen outside the app, and the database mainly keeps order details, the order number and the order status (the "whereabouts" of the order). Because the app stores so little, the biggest issues we found were not about leaked data but about how the ordering flow can be abused and how the private link is designed.

**Consultation summary**

| Prompt | Risk or consideration identified | Concrete suggestion for the team |
| --- | --- | --- |
| 1. Data and privacy | Very little personal data is stored, but order details and status still say things about a customer. The app doesn't verify who places an order. | Write data minimization down as a requirement, delete order details after a set time, show a short privacy notice, and limit order history to admins. |
| 2. Harm and fairness | Fake orders, orders from far away, and orders nobody picks up cost the restaurant food, time and money. | Require in app payment for orders made outside the restaurant, handle unpaid orders, rate limit new orders, and test with screen readers. |
| 3. Reviews and inspections | The private link is the most critical part, then the queries and schemas. | Inspect the link first (random token, expiration, server check), then queries and schemas, with defined roles, a checklist and issue tracking. |
| 4. Testing strategy | Tests are checked against requirements and misuse cases are planned. AI written tests could be weak. | Keep a traceability table, write misuse case tests for fake orders and link guessing, and break the code on purpose to check AI tests. |

#### 10.2.1 Quality review

##### Prompt 3: Reviews and inspections

**What we found.** When we asked the team what should be inspected first, we agreed that the **private link** is the most important part, followed by the **design of the queries and database schemas**. The private link is what gives access to an order, so if it is predictable or never expires, anyone could see or mess with someone else's order. The queries and schemas are next because the whole app depends on order data being stored and updated correctly. During the session we also listed four things to check: the link, the schema, accuracy of the data, and whether everything matches the requirements.

**Code quality observations.** Since the link logic and the database queries are small but critical pieces, a bug there affects every order. We suggested reviewing the code module by module instead of all at once, so each review stays focused and short. Sommerville says review meetings should be about 2 hours at most, and splitting by module makes that realistic.

**Action items:**

1. **Inspect the private link module first.**
   * *What:* Do a line by line program inspection of the code that creates and validates the private link.
   * *Why:* It is the only thing protecting an order, so it has the highest impact if it fails.
   * *How:* Check that the link uses a long random token (not the order number or an ID that counts up), that it expires when the order is picked up or cancelled, and that the server checks the token on every request.
2. **Inspect the queries and schemas second.**
   * *What:* Review the database schema and every query that creates, updates or reads an order.
   * *Why:* A wrong query can show the wrong status, lose an order, or mix two orders.
   * *How:* Use parameterized queries only, check that order status can only move in a valid order (received, preparing, ready, picked up), and check for missing constraints like unique order numbers.
3. **Set up a small review team with clear roles.**
   * *What:* Use the roles from Chapter 24: the code author, one or two inspectors, a scribe who writes down every issue, and a moderator who runs the meeting.
   * *Why:* Having someone who did not write the code look at it catches problems the author can't see.
   * *How:* Ideally one inspector is a teammate who worked on a different part (like the front end) and one person thinks from the restaurant's side, to check the flow against what a real restaurant needs.
4. **Use a checklist made for this app.**
   * *What:* Turn the four points from our session into a written checklist and add the fault classes from Figure 24.8 of the book.
   * *Why:* A checklist keeps the review focused and makes sure the same things are checked every time.
   * *How:* Example items: Is the link token random and long enough? Does it expire? Are all queries parameterized? Can an order status jump to an invalid state? Is every requirement covered by some part of the code? Are all error cases handled (order not found, link expired, restaurant closed)?
5. **Make sure findings actually get fixed.**
   * *What:* Track every finding until it is closed.
   * *Why:* A review is useless if the issues are written down and then forgotten.
   * *How:* Create an issue in their repository for each finding, assign an owner, and have the moderator do a follow up check before the next sprint ends, which is the post review step in Chapter 24.

##### Prompt 4: Testing strategy

**What we found.** The team told us they will test against the requirements and that they will also use **misuse cases**. We think this is a good plan, because misuse cases (Chapter 13) fit this app really well: the main risks we found are people abusing the ordering flow, not normal bugs.

**Action items:**

1. **Link every requirement to at least one test.**
   * *What:* Make a simple traceability table: requirement, test case, result.
   * *Why:* This proves the tests are really derived from the requirements and shows which requirements have no test yet.
   * *How:* Go through each requirement and user story and write at least one test for the normal case and one for an error case.
2. **Write misuse case tests for the problems we found.**
   * *What:* Turn the risks from prompt 2 into test cases.
   * *Why:* These are the situations most likely to hurt the restaurant.
   * *How:* Examples: one user creates 30 orders in one minute; someone changes a few characters in a private link to try to open another order; someone tries to use a link after the order was picked up; an order is placed from far away and never picked up.
3. **Check the tests written by an AI assistant.**
   * *What:* Do not accept AI generated tests without reviewing them.
   * *Why:* AI tests can look fine but test nothing useful, for example tests that always pass or that only check the happy path.
   * *How:* Make sure each AI test is tied to a requirement in the traceability table, read the assertions to see they check the actual result, and try breaking the code on purpose (for example, remove the link expiration check) to see if any test fails. If no test fails, the tests are too weak.

#### 10.2.2 Ethical considerations and societal implications

##### Prompt 1: Data and privacy

**What we found.** The app collects almost no personal data. Personal information and payment happen outside the app, and the database stores the order details, the order number and the order status. This is a good decision because it lowers the damage if there is ever a leak. Still, the order details and status can say things about a person (what they eat, when they order, when they will be at the restaurant), so they should be handled carefully. We also noticed that the app does not verify who placed an order, which connects to the problems in prompt 2.

The ACM/IEEE-CS principles at stake here are **PUBLIC** (act in the interest of the people using it) and **PRODUCT** (meet high professional standards), since keeping data small and protected is part of building a responsible product.

**Action items:**

1. **Keep collecting as little as possible and write it down as a rule.**
   * *What:* Add a requirement that the app only stores what it needs to complete an order.
   * *Why:* Right now this is true, but if it's not written down, new features could start collecting more without anyone noticing.
   * *How:* Add a nonfunctional requirement like "The system shall not store customer payment or identity data" and check it during reviews.
2. **Decide now how long order data is kept.**
   * *What:* Set a retention rule for order details and status.
   * *Why:* There's no reason to keep a customer's order history forever, and old data is only a risk.
   * *How:* Delete or anonymize order details a set time after pickup (for example 30 days), keeping only totals the restaurant needs for its own reports.
3. **Be clear with customers about what is stored.**
   * *What:* Show a short notice when the customer places an order.
   * *Why:* People should know what happens with their information, even if it's small.
   * *How:* One or two lines at checkout, like "We only save your order and its status to prepare it. Order details are deleted after 30 days."
4. **Limit who can see order data inside the restaurant.**
   * *What:* Only staff who need the orders should see them.
   * *Why:* Even small data can be misused by someone inside.
   * *How:* Separate kitchen and admin views so that only admins can see the full order history.

##### Prompt 2: Harm and fairness

**What we found.** The main harm we found is to the **restaurant itself**. Since the app does not confirm who places an order and payment happens outside, someone could create a bunch of fake orders, or order from far away and never show up. The restaurant would cook food, waste ingredients and time, and not get paid. This affects small restaurants the most, since they can't absorb those losses. On the user side, the team follows accessibility design guidelines and relies on the accessibility features phones already have, which is a good start.

This connects to the **CLIENT AND EMPLOYER** principle, because the software should protect the interests of the restaurant that uses it, and to **PUBLIC**, since customers with disabilities should be able to order too.

**Action items:**

1. **Require in app payment for orders made from outside the restaurant.** (This was our main suggestion in class.)
   * *What:* If the customer is not at the restaurant, they must pay in the app before the kitchen starts the order.
   * *Why:* It stops fake or abandoned orders from costing the restaurant money.
   * *How:* Add a requirement that remote orders are only sent to the kitchen once payment is confirmed. In person orders can still pay at the counter.
2. **Plan for orders that never get paid.**
   * *What:* Add rules for what happens with orders that are not picked up.
   * *Why:* The team has to accept that some orders won't be paid and design for it.
   * *How:* Let the restaurant mark an order as "not picked up" after a time limit, and keep a count per phone number or account so repeated no shows can be blocked.
3. **Limit how many orders can be placed in a short time.**
   * *What:* Add a rate limit on new orders.
   * *Why:* This blocks someone from flooding the restaurant with fake orders.
   * *How:* For example, a maximum of 3 active orders per customer, and a confirmation step if more are placed in a few minutes.
4. **Test accessibility for real instead of only relying on the phone.**
   * *What:* Test the app with a screen reader and with large text turned on.
   * *Why:* Phone accessibility features only work if the app is built to support them (labels on buttons, good contrast, no text inside images).
   * *How:* Run the main ordering flow with TalkBack or VoiceOver and fix anything that can't be read or reached, and add Spanish and English options since the app will be used in Costa Rica.

**Proposed requirements:**

* *REQ-R1:* The system shall only send an order placed from outside the restaurant to the kitchen after the payment has been confirmed in the app.
* *REQ-R2:* The system shall not allow a customer to have more than 3 active orders at the same time.

### 10.3 Pharmacy App (Pharmafind)

Pharmafind lets users search for pharmacies and check if they have a product in stock. To do that, it stores pharmacy data (license, location and inventory), information about the pharmacy owners, and uses the user's current location. This project deals with health, so mistakes here can affect whether someone gets their medicine. That makes both quality and ethics more serious than in a normal search app.

**Consultation summary**

| Prompt | Risk or consideration identified | Concrete suggestion for the team |
| --- | --- | --- |
| 1. Data and privacy | Owner license and ID can be used for fraud. User location and searches can reveal health information. Showing every pharmacy's full inventory and location to anyone is risky. | Define permission sets per persona (user, owner, admin), show availability instead of full inventory, protect and verify licenses, don't save location, and don't link searches to users. |
| 2. Harm and fairness | Stale stock sends sick people to pharmacies without their medicine. False wheelchair access claims hurt people with disabilities. | Update stock every day and show the last update date, verify accessibility info with user reports, and design for older users and slow connections. |
| 3. Reviews and inspections | Adapters to external systems can leak data. The Layer 3 back end models control who sees what. | Inspect adapters first, then back end models and data, with a cybersecurity and a healthcare specialist, a user story checklist, red teaming and tracked fixes. |
| 4. Testing strategy | Tests come from requirements. Multiple AIs are used to check AI tests, but they can share the same blind spots. | Keep a traceability table, test stale stock and permissions per persona, and add a human review of every AI test. |

#### 10.3.1 Quality review

##### Prompt 3: Reviews and inspections

**What we found.** We agreed with the team that the first thing to inspect should be the **adapters**, which are the connections to external systems, to make sure no data is leaking through them. After that, the **external systems modules and the Layer 3 back end code models**, and finally the pharmacy data itself. For the checklist, the idea was to use the **user stories** to check every possible situation. For methods, we talked about a **static review focused on cybersecurity** and **red teaming**, and about having a **cybersecurity specialist and a healthcare specialist** on the review team.

**Code quality observations.** The adapters are where their code talks to systems they don't control, so they are the place where bad data can come in and private data can go out. If each adapter handles errors and data formats in its own way, bugs will be hard to find. We think the adapters should follow one common interface so they can be reviewed and tested the same way.

**Action items:**

1. **Inspect the adapters first.**
   * *What:* Do a line by line program inspection of every adapter that connects to an external system.
   * *Why:* This is where data enters and leaves the app, so a mistake here can leak owner or user data or bring in wrong stock data.
   * *How:* Check what fields each adapter sends out (only the ones needed), how it handles a timeout or an error from the external system, and that no keys, passwords or tokens are written in the code or printed in logs.
2. **Then inspect the Layer 3 back end models and the pharmacy data.**
   * *What:* Review the back end models that store pharmacies, owners and inventory.
   * *Why:* These models decide who can see what, so they connect directly to the privacy risks in prompt 1.
   * *How:* Check that the owner's license number and ID are never returned in public search results, and that every model has a "last updated" field for stock.
3. **Build the review team around the two specialists we suggested.**
   * *What:* Code author, a moderator, a scribe, a cybersecurity specialist and a healthcare specialist.
   * *Why:* The cybersecurity person looks for leaks and fraud, and the healthcare person checks that the app makes sense for real patients and pharmacies (for example, that prescription medicine is not handled like a normal product). A normal developer could miss both.
   * *How:* If they can't get real specialists, one teammate can take each role and prepare by reading Chapter 13 and the pharmacy requirements before the meeting.
4. **Use a checklist based on the user stories.**
   * *What:* For every user story, write down the normal case and the problem cases.
   * *Why:* This makes sure they check "all of the possible situations", like we discussed, and not just the happy path.
   * *How:* Example items: What happens if the pharmacy's stock data is old? What does a normal user see vs a pharmacy owner vs an admin? Is the user's location stored anywhere? Can a fake owner register with a stolen license number? Plus the exception management checks from Figure 24.8 for every adapter.
5. **Add red teaming after the static review.**
   * *What:* Have someone try to attack the app on purpose.
   * *Why:* A static review finds problems in the code, but red teaming finds problems in how the parts work together.
   * *How:* Try to register as an owner with someone else's license, try to see other users' locations, and try to get the full inventory of every pharmacy in one request.
6. **Track findings until they are fixed.**
   * *What:* Each finding gets an issue, an owner and a deadline.
   * *Why:* Security findings especially can't be left open.
   * *How:* Mark security findings as high priority, and have the moderator check them before release as a follow up check (Chapter 24).

##### Prompt 4: Testing strategy

**What we found.** The team derives their tests from the requirements, and to check tests written by AI, they plan to use several different AIs to cross check them.

Using more than one AI is a good idea, but we pointed out that two AIs can make the same mistake, since they learned from similar data. A person still has to look at the tests and compare them with the requirements.

**Action items:**

1. **Keep a traceability table between requirements and tests.**
   * *What:* A table that links each requirement and user story to the tests that cover it.
   * *Why:* This is the proof that the tests come from the requirements, and it shows gaps right away.
   * *How:* One row per requirement, with test IDs and the last result.
2. **Add tests for stale stock and wrong pharmacy info.**
   * *What:* Test what the app shows when stock data is old or when the pharmacy info is not correct.
   * *Why:* These are the situations that can actually hurt a patient (see prompt 2).
   * *How:* Examples: stock last updated 3 days ago should show a warning; an external system that does not respond should not leave old data shown as "in stock".
3. **Test permissions by persona.**
   * *What:* Write tests for each persona (normal user, pharmacy owner, admin).
   * *Why:* This proves that the permission sets we suggested in prompt 1 actually work.
   * *How:* A normal user should never get an owner's license number or ID, and an owner should only be able to edit their own pharmacy.
4. **Have a person review AI tests, not just other AIs.**
   * *What:* Use multiple AIs like they planned, but add a human step.
   * *Why:* AI tests can look good but have weak assertions or only test the easy cases.
   * *How:* For each AI test, a teammate checks which requirement it covers and that the assertion checks the real result. Then they break something on purpose (like removing the permission check) and make sure at least one test fails.

#### 10.3.2 Ethical considerations and societal implications

##### Prompt 1: Data and privacy

**What we found.** Pharmafind handles more sensitive data than it looks like at first:

* **Pharmacy owner data**, like the license number and owner ID. If this leaks, someone could use it to commit fraud, for example registering a fake pharmacy or pretending to be the owner.
* **The user's current location**, which shows where a person is and, over time, where they live and move.
* **What users search for.** Even though it's "only search", searching for a medicine can reveal a person's health condition. A list of someone's searches is basically health information.
* **Full inventory and locations of all pharmacies.** In class we told the team that showing every pharmacy's full inventory and location to anyone could be risky. For example, it could show where expensive or controlled medicine is kept, which could make those pharmacies a target.

The principles at stake are **PUBLIC** (the health and safety of users comes first) and **CLIENT AND EMPLOYER** (the pharmacies trust the app with their business data). Our main suggestion was to take this exposure into account and to define the **permission set of each persona** (normal user, pharmacy owner, administrator) so each one only sees what they need.

**Action items:**

1. **Define permission sets for each persona.** (Our main suggestion in class.)
   * *What:* Write down exactly what each persona can see and do.
   * *Why:* Right now the risk is that everyone sees everything. Role based access limits the damage if an account is abused.
   * *How:* Normal user: pharmacy name, location, and whether a product is available. Pharmacy owner: can edit only their own pharmacy and inventory. Administrator: can verify owners and see licenses. Add these as requirements and enforce them in the back end, not only in the interface.
2. **Don't show the full inventory to everyone.**
   * *What:* Show availability, not exact quantities, and only for the product the user searched.
   * *Why:* This lowers the risk we talked about in class, where someone could map out which pharmacies have the most valuable products.
   * *How:* Show "available" or "not available" instead of exact numbers, and block requests that try to download the whole inventory at once.
3. **Protect the owner's license and ID.**
   * *What:* Treat them as confidential data.
   * *Why:* This is the main fraud risk we found.
   * *How:* Encrypt them in the database, only show them to admins, and verify each license against the official pharmacy registry before a pharmacy goes live in the app.
4. **Use location only while searching.**
   * *What:* Ask permission for location and don't save it.
   * *Why:* There's no need to keep a history of where users have been.
   * *How:* Use the location to sort results and then throw it away, and let users type an area by hand if they don't want to share their location.
5. **Don't link searches to users.**
   * *What:* Decide now on retention for search data.
   * *Why:* Search history can reveal health conditions.
   * *How:* Don't store searches with the user's account. If they need statistics, store only totals (like "product X was searched 200 times this week") with no user attached.

##### Prompt 2: Harm and fairness

**What we found.** The main harm comes from **wrong information**:

* **Stale stock data.** If the stock is not updated, the app can say a pharmacy has a medicine when it doesn't. A person could travel to the pharmacy and not get their medicine, which is worse for people who are sick, elderly, live far away or depend on public transportation.
* **False accessibility info.** A pharmacy could say it has wheelchair access when it doesn't. A person in a wheelchair would go there and not be able to get in.

These situations hurt people who already have a harder time getting their medicine. This connects to **PUBLIC** and **PRODUCT**, since the app has to give correct information when people's health depends on it.

**Action items:**

1. **Update stock every day and show when it was updated.** (Our suggestion in class.)
   * *What:* Make daily stock updates a requirement and show a "last updated" date next to each result.
   * *Why:* Users can decide if they trust the data before going to the pharmacy.
   * *How:* Sync through the adapters at least once a day. If a pharmacy hasn't updated in more than a day, show a warning and suggest calling first, with a button to call the pharmacy.
2. **Verify accessibility information.**
   * *What:* Don't just trust what the pharmacy says.
   * *Why:* False info here directly harms people with disabilities.
   * *How:* Let users report wrong accessibility info, mark it as "reported by the pharmacy" vs "confirmed", and have the admin review pharmacies that get reports.
3. **Make the app usable for older users and slow connections.**
   * *What:* Design for the people who use pharmacies the most.
   * *Why:* Many people who need medicine often are older, and not everyone has a good phone or data plan.
   * *How:* Big text and simple screens, support for screen readers, and a light version of the search that works with a weak connection.

**Proposed requirements:**

* *REQ-P1:* The system shall show the date and time of the last stock update next to every search result, and shall show a warning when the stock has not been updated in more than 24 hours.
* *REQ-P2:* The system shall let users report incorrect accessibility information, and shall label accessibility information as "reported by the pharmacy" until an administrator confirms it.

### 10.4 Finance App

The Finance App helps users manage their money. Users import their bank statements as CSV files, and the app keeps a record of all their transactions, where they buy, their investments and how they manage their money. Right now it only supports CSV files from **BAC** and **Banco Nacional**. Out of the three projects, this one handles the most sensitive personal data, and its biggest technical weak point is the CSV import.

**Consultation summary**

| Prompt | Risk or consideration identified | Concrete suggestion for the team |
| --- | --- | --- |
| 1. Data and privacy | Transactions, investments and spending data can reveal income, patterns, location and habits, which could make a user a target. | Encrypt data at rest and in transit, mask account numbers, collect only what features need, ask for consent, allow data deletion, and limit access to the owner of the data. |
| 2. Harm and fairness | Only BAC and Banco Nacional are supported, so users of other banks get errors and a template change can break the app. | Support other banks and templates, show a clear message when a file isn't recognized, handle colones and dollars correctly, and support Spanish and English. |
| 3. Reviews and inspections | The CSV import is tied to two bank templates, and the API and database classes hold the most sensitive data. | Inspect the CSV import first, then database and API classes, compare specs and diagrams with the code, and track every finding. |
| 4. Testing strategy | Tests come from requirements and CSV tests exist. AI tests could pass without really checking anything. | Keep a traceability table, build a set of sample CSV files, use partition and boundary testing for amounts, and review every AI test. |

#### 10.4.1 Quality review

##### Prompt 3: Reviews and inspections

**What we found.** With the team we went over what should be reviewed: the **specifications**, the **architecture diagrams**, the **tests**, and the **classes and components in the code**. Inside the code, the parts that should go first are the ones with **API connections and databases**, because that's where the financial data is read, stored and sent.

**Code quality observations.** From what the team told us, the CSV import is built around the exact templates of BAC and Banco Nacional. If a user uploads a file from another bank, or if one of these banks changes its template, the app throws errors. That tells us the parsing logic is tightly tied to those two formats. In code quality terms, this is fragile: one small change from a bank can break the main feature of the app. We think this module needs to be the first thing inspected and probably redesigned.

**Action items:**

1. **Inspect the CSV import module first, before the rest of the code.**
   * *What:* Do a line by line program inspection of the code that reads and parses the bank CSV files.
   * *Why:* It's where all the data enters the app, and it's the part we already know breaks with other banks or changed templates.
   * *How:* Check what happens with a missing column, columns in a different order, an empty file, extra rows at the top or bottom, different date formats, and amounts with commas or periods.
2. **Then inspect the database and API connection classes.**
   * *What:* Review the classes that save transactions and the ones that connect to outside services.
   * *Why:* These hold and move the most sensitive data in the app.
   * *How:* Check that queries are parameterized, money is stored as a decimal type and not a float (floats cause rounding errors), and that no account numbers or amounts are printed in logs.
3. **Review the specifications and architecture diagrams against the code.**
   * *What:* Compare what the documents say with what the code actually does.
   * *Why:* Sommerville points out that inspections can check models and documents, not only code, and it's common for diagrams to get out of date.
   * *How:* For each component in the architecture diagram, find the class that implements it, and for each requirement in the specification, find the code and test that cover it.
4. **Set up the review team and the checklist.**
   * *What:* Code author, a moderator, a scribe, and one inspector focused on security.
   * *Why:* With financial data, someone has to be looking specifically for leaks while others look for logic errors.
   * *How:* Use a checklist with the fault classes from Figure 24.8, plus items for this app: Is the file validated before it's processed? Are all money values decimals? Is every currency labeled? Is any sensitive data in logs? Is every error shown to the user in a clear way?
5. **Follow up on the findings.**
   * *What:* Every finding becomes an issue with an owner.
   * *Why:* So the fixes actually happen before the final delivery.
   * *How:* The moderator checks that each issue is closed and that the module is reviewed again if the fix was big (like redesigning the CSV import).

##### Prompt 4: Testing strategy

**What we found.** The team derives tests from the requirements. They also have tests to make sure the CSV is read correctly, which is important because if a bank changes its template, errors appear. For tests written by AI, their plan is to tell the AI agent to derive extra tests from the requirements, covering things that could go wrong and common cases.

We liked that they are already asking the AI for edge cases, but the AI tests still need to be checked by a person.

**Action items:**

1. **Keep a traceability table.**
   * *What:* Link each requirement to its tests.
   * *Why:* It's the proof that the tests are derived from the requirements and shows what's missing.
   * *How:* One row per requirement, with the test IDs and their result.
2. **Build a set of sample CSV files to test with.**
   * *What:* A folder of realistic (but fake) CSV files for testing.
   * *Why:* The CSV import is the most fragile part, so it needs the most tests.
   * *How:* Include a correct file from each supported bank, a file with a changed template (renamed or reordered columns), a file from an unsupported bank, an empty file, a file with corrupted rows, and files with amounts in colones and in dollars.
3. **Use partition and boundary testing for amounts.**
   * *What:* Test groups of values, not random ones (Chapter 8).
   * *Why:* Money bugs usually happen at the edges.
   * *How:* Test zero, negative amounts (refunds), very large amounts, amounts with decimals, and the same amount in both currencies.
4. **Check the quality of the AI generated tests.**
   * *What:* Review every test the AI agent writes before adding it.
   * *Why:* An AI can write tests that always pass or that don't really check the result, which gives a false feeling of safety.
   * *How:* Make sure each AI test is linked to a requirement in the traceability table, read the assertions to see they compare real values, and break the code on purpose (for example, make the parser skip the last row) to confirm that at least one test fails.

#### 10.4.2 Ethical considerations and societal implications

##### Prompt 1: Data and privacy

**What we found.** This app collects a lot of sensitive data: records of all transactions, where people buy, their investments and how they manage their money. If this data leaks, it shows:

* How much a person earns and how much they spend.
* Their spending **patterns**, like where they go and when.
* Their **location** and **personal habits**.

With this information, a user could become a **target** for robbery, scams or identity theft. For example, someone who knows a person goes to the same place every Friday and has a lot of money could plan a crime around that. The people harmed would be the users, and also their families.

The principles at stake are **PUBLIC** (protecting the users' safety comes before everything) and **PRODUCT** (financial software has to meet a very high standard). It also connects to Chapter 13, since this data is exactly what attackers look for.

**Action items:**

1. **Encrypt the data and mask account numbers.** (Our suggestion in class.)
   * *What:* Encrypt transaction and investment data both when it's stored (at rest) and when it's sent (in transit), and mask account numbers in the interface.
   * *Why:* If someone gets the database or intercepts traffic, the data is useless to them. Masking stops people from seeing the full account number if they look at the user's screen.
   * *How:* Use HTTPS for everything, turn on encryption in the database, and only show the last 4 digits of account numbers (like \*\*\*\* 4521).
2. **Collect only what the features need.** (Our suggestion in class.)
   * *What:* Go through every field the app stores and remove the ones no feature uses.
   * *Why:* Data that isn't stored can't leak. For example, if location isn't required for any feature, it shouldn't be stored.
   * *How:* Make a list of every field, write next to it which feature uses it, and delete the fields that have no use. When importing the CSV, skip columns the app doesn't need.
3. **Ask for consent and let users delete their data.**
   * *What:* Explain what the app saves before the first import and give a way to delete it.
   * *Why:* It's the user's financial information, so they should decide what happens to it.
   * *How:* A short screen before the first import that explains what's saved, and a "delete my data" option in settings that removes imported statements and the account.
4. **Limit access by role.**
   * *What:* Only the user can see their own transactions.
   * *Why:* Even developers or admins shouldn't be able to browse users' finances.
   * *How:* Check on the back end that every request only returns data that belongs to the logged in user, and keep a log of any admin access.

##### Prompt 2: Harm and fairness

**What we found.** The app only works with **BAC and Banco Nacional** for now. If someone uses another bank, or if one of these banks changes its CSV template, the app gives an error. This means:

* People who bank somewhere else can't use the app at all. Often these are people using smaller banks or cooperatives, so the app ends up leaving out part of the population.
* Even users of the two supported banks could suddenly lose access the day their bank changes its file format.
* If the file is read wrong without an error, the user could make money decisions based on wrong numbers, which could hurt them financially.

This connects to **PUBLIC** (the app should be fair to everyone it's meant for) and **PRODUCT** (it should work reliably). Our main suggestion in class was to allow other banks and their templates.

**Action items:**

1. **Support other banks and their templates.** (Our main suggestion in class.)
   * *What:* Make it possible to add new banks and new template versions without rewriting the importer.
   * *Why:* Right now users of other banks are left out, and any change from BAC or Banco Nacional breaks the app.
   * *How:* Make one small parser (adapter) per bank, all following the same interface, so adding a bank is just adding a new module. Save the template definitions in a config file instead of hard coding them, so a template change only needs a config update.
2. **Show a clear message when a file isn't recognized.** (Our suggestion in class.)
   * *What:* Instead of failing silently or crashing, tell the user what happened.
   * *Why:* A user who just sees an error doesn't know if it's their fault or the app's, and silent failures could show wrong totals.
   * *How:* Show something like "We couldn't read this file. Right now we support BAC and Banco Nacional. Make sure you downloaded the CSV statement from your bank." Never show partial data from a file that failed.
3. **Handle both colones and dollars correctly.** (Our suggestion in class.)
   * *What:* Read the currency of each transaction and never mix them.
   * *Why:* In Costa Rica many people have accounts in both colones and dollars. Adding them together as if they were the same would give totally wrong numbers.
   * *How:* Store the currency with every transaction, show totals per currency, and test with files in both.
4. **Support Spanish and English.** (Our suggestion in class.)
   * *What:* Make the interface available in both languages.
   * *Why:* Most users will be Spanish speakers, and people who aren't comfortable with English shouldn't be left out of an app about their own money.
   * *How:* Keep all interface text in language files instead of in the code, with Spanish as the default.

**Proposed requirements:**

* *REQ-F1:* The system shall allow new banks and new CSV template versions to be added through configuration, without changing the import code.
* *REQ-F2:* When an imported file does not match any supported template, the system shall reject the whole file, import no data from it, and show a message that lists the supported banks.
* *REQ-F3:* The system shall store the currency of every transaction and shall never add amounts in different currencies together.
