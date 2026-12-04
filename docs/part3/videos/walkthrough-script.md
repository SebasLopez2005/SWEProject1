# Walkthrough video script (target 9:15, limit 10:00)

**Purpose (assignment):** explain the main SpecKit artifacts (constitution, specs, plans, tasks,
research, data model) and say when we stopped improving them and moved on to implementation.

**Slides:** the 28-slide walkthrough deck (`walkthrough-slides.pdf` in this folder, or the
Claude Artifact). Each slide's footer names the file in the repository, so we mention the file
instead of opening it.

**Speakers:** Sebastian (S) and Diego (D) alternate by section. Times are cumulative targets at
about 140 words a minute (about 1,300 spoken words in total). Lines in quotes are said aloud.

---

## Part 1 · What we built and where it lives (0:00–1:25)

### Slide 1 · Cover (S, 0:00–0:12)

> "Hi, we're Sebastian Lopez and Diego Bonilla. For Project 3 we rebuilt our Fitness and Workout
> Log from scratch with GitHub SpecKit, using Claude Code as the agent. We'll walk through every
> SpecKit artifact and explain when we stopped improving each one."

### Slide 2 · What we built (S, 0:12–0:32)

> "The result is an offline-first workout log for iPhone, built in five slices, P1 to P5. 171 of
> 172 tasks are done, 206 tests pass, and every SpecKit step has its own pull request. It's Expo
> and SQLite on the phone, Supabase in the cloud. The app is in apps/speckit, and the report is
> docs/part3/REPORT.md."

### Slide 3 · Where we started (D, 0:32–0:50)

> "SpecKit was fed our design from deliverables one and two: 31 user stories, the training
> requirements, the CONTRACTS file and our diagrams, all in docs/part2/design. The one-shot
> apps from Part 2 were not inputs; our constitution forbids copying them."

### Slide 4 · How SpecKit works (D, 0:50–1:10)

> "SpecKit has seven commands, each writing a file we can review: constitution, specify,
> clarify, plan, tasks, analyze and implement. Our rule was one pull request per step. SpecKit
> was installed unmodified in PR 55, so every later diff shows only our changes."

### Slide 5 · Repository map (D, 1:10–1:25)

> "Here's where everything lives: the constitution in .specify/memory, one folder per slice
> under specs, every prompt word for word in docs/part3/prompts, and simulator screenshots in
> docs/part3/evidence."

## Part 2 · The constitution (1:25–3:00)

### Slide 6 · Section (S, 1:25–1:28)

> "First, the constitution, in constitution.md."

### Slide 7 · v1.0.0, six principles (S, 1:28–1:55)

> "Version 1.0.0, in PR 56, replaced every placeholder with six principles: the approved design
> is the baseline; offline durability, our only non-negotiable, meaning a confirmed set is never
> lost; owner isolation; exact units and dates; a fast, accessible native app; and nothing is
> done until a test or the simulator shows it."

### Slide 8 · v1.1.0, the review (S, 1:55–2:20)

> "We then reviewed it against our own design and found eight problems. The biggest: an old
> scope file excluded rest timers and bodyweight that newer requirements include, so we added an
> order of precedence. We also made tests mandatory, overriding SpecKit's default, and added
> Principle Seven: build from specs, in slices P1 to P5. That's version 1.1.0, PR 57."

### Slide 9 · v1.1.1, the patch (S, 2:20–2:35)

> "Analyze later showed that setup tasks can't cite a requirement, so they now cite the plan or
> a research decision. That wording fix is version 1.1.1."

### Slide 10 · Why we stopped (S, 2:35–3:00)

> "Why did we stop there? Every SpecKit step had tested the constitution and it held. Every plan
> passed the Constitution Check, seven out of seven; tasks came out test-first; and analyze found
> the last wording problem. The only open question, where warm-ups and mobility go, was a scope
> decision, not a broken rule, and we settled it in the P5 spec without changing a principle."

## Part 3 · One full cycle on P1 (3:00–5:35)

### Slide 11 · Section (D, 3:00–3:04)

> "Now one full cycle in detail, on P1, offline workout recording."

### Slide 12 · Specify (D, 3:04–3:25)

> "SpecKit only sees the prompt and the constitution, so our prompt carried the requirement IDs
> with their meanings, the validation limits, and what belongs to later slices. The spec has
> five independently testable stories, 33 requirements and seven success criteria."

### Slide 13 · Clarify (D, 3:25–3:45)

> "Clarify asked five questions. We accepted four recommendations and overrode one: data logged
> before signing up moves into the first account automatically. That changed storage already in
> P1, which P2 relies on."

### Slide 14 · Plan (S, 3:45–4:08)

> "The plan has four layers: screens, domain rules, data and a UI kit. Key choices: tests run
> the same SQL as the phone; every change writes an outbox entry for P2 to upload; weights are
> stored exactly; and screens refresh only what changed, fixing the lag from Part 2."

### Slide 15 · Research (S, 4:08–4:25)

> "research.md records thirteen decisions with rejected alternatives. Four changed while we
> built, and each change went back into the file, like R6, after Hang Clean was misclassified as
> a timed exercise."

### Slide 16 · Data model (S, 4:25–4:40)

> "The data model has ten tables, rules like one active workout per owner, and three state
> machines: workout, set row and rest timer."

### Slide 17 · Tasks (D, 4:40–4:58)

> "Tasks gave us 77 tasks in eight phases, always tests first, then domain, repository, screens
> and a simulator check. T030, for example, records 20 sets, reopens the database and expects
> all 20."

### Slide 18 · Analyze (D, 4:58–5:15)

> "Analyze is read-only and found nine issues. We fixed the five most serious: missing
> citations, a mismatched undo rule, and a missing task for first-time-user timing. The critical
> one led to the constitution patch."

### Slide 19 · Implementation (D, 5:15–5:35)

> "We built P1 one story per pull request, checking each on the simulator in airplane mode.
> Tests grew from 29 to 104, and four surprises were written back into research or the plan."

## Part 4 · P2 to P5, and the results (5:35–9:15)

### Slide 20 · Section (S, 5:35–5:40)

> "We repeated the cycle four more times, one spec PR and one implement PR per slice."

### Slide 21 · P2, accounts and sync (S, 5:40–6:10)

> "P2 adds accounts and sync without touching recording, because P1 already had the outbox.
> If two phones edit the same record, both versions stay until the lifter chooses. The plan uses
> Supabase with row-level security and one checked write function, tested with real Postgres in
> PGlite. Building it uncovered a P1 bug, fixed in migration three and research R23."

### Slide 22 · P3, history and library (S, 6:10–6:30)

> "P3 adds History and Library: browse, filter and correct past workouts, custom exercises, and
> how to perform each exercise on a body figure. A stuck database migration found on the
> simulator was fixed with migration five."

### Slide 23 · P4, progress (D, 6:30–6:55)

> "P4 shows progress: exercise graphs, weekly volume, a muscle map and a monthly report, all
> read-only. Analyze caught that warm-ups couldn't be excluded, so the query counts only working
> sets. In our final review we found the P4 spec had been committed as a blank template, and
> restored it from the plan and tasks in PR 85."

### Slide 24 · P5, goals and more (D, 6:55–7:20)

> "P5 adds goals, bodyweight, CSV export, reminders and warm-up sets. Its clarify round settled
> the warm-up question: warm-ups built, mobility and the Live Activity deferred and written down.
> Its plan has our only Complexity Tracking entry, rebuilding a table because SQLite can't change
> a check constraint."

### Slide 25 · Live cloud (S, 7:20–7:45)

> "Finally we connected a real Supabase project. Signing up in the app uploaded everything on
> the phone: thirty workouts, settings, a custom exercise, a goal and two bodyweight readings. A
> live test also checks that one user can't see another's data."

### Slide 26 · Specs are living documents (S, 7:45–8:10)

> "Whenever building proved an artifact wrong, we fixed the artifact in the same pull request,
> not just the code. This table shows examples from every slice; the full list is in section
> eight of the report."

### Slide 27 · By the numbers (D, 8:10–8:35)

> "In total: 24 stories, 97 requirements, 44 research decisions, 171 of 172 tasks and 206 tests.
> Every plan passed the Constitution Check, and every slice was checked on the simulator."

### Slide 28 · Where it stands (D, 8:35–9:15)

> "What's still open is listed in the report: timing with a first-time tester, a VoiceOver pass
> and an airplane-mode run on a real iPhone, and the two features deferred in P5. Thanks for
> watching."

---

*Recording tips: present the deck full screen and keep this script on a second screen or your
phone. If you run long, shorten slides 15, 16 and 26 first.*
