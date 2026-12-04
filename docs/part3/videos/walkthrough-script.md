# Walkthrough video script, word for word (limit 10:00)

**What this is:** everything to say, in order, for the 28-slide walkthrough deck
(`walkthrough-slides.pdf` in this folder, or the Claude Artifact). Read the text under each slide
exactly as written, and move to the next slide at each heading.

**Who reads:** Sebastian (S) and Diego (D) swap by section, as marked.

**Length:** about 1,430 words, roughly 9 to 9½ minutes at a steady presenting pace (150–160
words a minute). Don't add lines. If a practice run goes over 10 minutes, skip the sentences marked *(optional)*.

---

## Sebastian

### Slide 1 · Cover

Hi, I'm Sebastian Lopez, and I'm here with Diego Bonilla. For Project 3 we rebuilt our Fitness
and Workout Log app from scratch with GitHub SpecKit, using Claude Code as the coding agent. In
this video we'll walk through every SpecKit artifact we produced, what we changed in each one,
and why we decided it was good enough to move on to implementation.

### Slide 2 · What we built

The result is an offline-first workout log for the iPhone: you can record a workout with no
connection, and nothing you confirm is ever lost. We built it in five slices, P1 to P5. 171 of
172 tasks are done, 206 automated tests pass, and every SpecKit step is its own pull request,
thirty in total. It uses Expo and SQLite on the phone and Supabase in the cloud. The code is in
apps/speckit, and the full report is docs/part3/REPORT.md.

## Diego

### Slide 3 · Where we started

SpecKit wasn't given any old code. It was given our design from deliverables one and two: the
31 user stories, the training requirements, our CONTRACTS file with the validation and sync
rules, and our Mermaid diagrams, all in docs/part2/design. The one-shot apps from Part 2 were not
inputs, and our constitution forbids copying them.

### Slide 4 · How SpecKit works

SpecKit has seven commands, and each one writes a file we can review. Constitution sets the
rules. Specify writes the spec. Clarify asks up to five questions and writes the answers back.
Plan writes the plan, research and data model. Tasks writes the task list. Analyze checks
everything for consistency. And implement builds it. Our rule was one pull request per step, and
we installed SpecKit unmodified in PR 55, so every later diff shows only our changes.

### Slide 5 · A map of the repository

Here's where everything lives. The constitution is in .specify/memory. Each slice has its own
folder under specs, with its spec, plan, research, data model and tasks. Every prompt we gave
SpecKit is saved word for word in docs/part3/prompts, and the simulator screenshots are in
docs/part3/evidence.

## Sebastian

### Slide 6 · The constitution

Let's start with the constitution, in constitution.md. It went through three versions.

### Slide 7 · v1.0.0, six principles

Our first version, 1.0.0 in PR 56, replaced every placeholder in SpecKit's template with six
principles. One: our approved design is the baseline, so every requirement and task cites its
source. Two, our only non-negotiable: offline durability, meaning a confirmed set is saved in one
transaction and never lost. Three: users only see their own data. Four: exact units and dates.
Five: a fast, native, accessible app. And six: nothing is done until a test or the simulator
proves it.

### Slide 8 · The review found eight problems

Before writing any spec, we reviewed it against our design and found eight problems. The biggest
was a contradiction: our old scope file excluded rest timers and bodyweight, but newer
requirements include them, so we added a rule that newer documents win. We overrode SpecKit's
default that tests are optional, so every story starts with failing tests. And we added a seventh
principle: build from the specs, with no Part 2 code, in slices P1 to P5. That became version
1.1.0, in PR 57.

### Slide 9 · The patch from analyze

Later, analyze showed that setup tasks, like installing packages, can't cite a requirement. So
setup tasks now cite the plan or research decision instead. The intent didn't change, so this
was a patch, version 1.1.1.

### Slide 10 · Why we stopped improving it

We stopped at 1.1.1 because every SpecKit step had tested the constitution, and it held. The plan
passed the Constitution Check, seven out of seven. Tasks came out test-first, as we asked. And
analyze found the last wording problem. The only open question was where warm-ups and mobility
belong, and that's a scope decision, not a broken rule. We settled it later in the P5 spec
without changing any principle, which confirmed we were right to stop.

## Diego

### Slide 11 · One full cycle: P1

Now one full cycle in detail, on P1, offline workout recording.

### Slide 12 · The spec

SpecKit only sees the prompt and the constitution, so our prompt carried the context: every
requirement ID with its meaning, the validation limits, and what belongs to later slices. The
spec came back with five user stories that can each be tested alone, 33 functional requirements
and seven success criteria. The prompt is saved as prompt 03.

### Slide 13 · Clarify

Clarify asked five questions. We accepted four recommendations, like a default rest of 120
seconds. We overrode one: SpecKit suggested asking the user what to do with data logged before
signing up, and we decided it simply moves into the first account. That changed storage already
in P1, and P2 depends on it. The answers are written back into the spec.

## Sebastian

### Slide 14 · The plan

The plan splits the app into four layers: screens, domain rules, data, and a shared UI kit. It
made five choices. The tests run the same SQL as the phone. Every change writes an outbox entry
from day one, ready for P2. Weights are stored exactly. Screens refresh only what changed, which
fixed the lag in our Part 2 apps. And package versions were checked, not guessed. The plan
passed the Constitution Check before and after design.

### Slide 15 · Research

research.md records thirteen decisions, each with the alternatives we rejected. Four changed
while we built, and every change was written back into the file. For example, R6 sent Hang Clean
to timed sets by mistake, so we fixed the rule and recorded it.

### Slide 16 · Data model and contracts

The data model has ten tables, rules like one active workout per person, and three state
machines: the workout, each set, and the rest timer. *(optional)* The contracts folder holds the
repository API and a schema that the tests check every upload against.

## Diego

### Slide 17 · Tasks

Tasks produced 77 tasks in eight phases. Every story follows the same order: failing tests,
domain rules, repository, screens, and a simulator check in airplane mode. Task T030, for
example, records twenty sets, reopens the database, and expects all twenty to be there.

### Slide 18 · Analyze

Analyze only reports; it doesn't change anything. It found nine issues and we fixed the five most
serious: missing citations, an undo rule that didn't match, and a missing task for timing a
first-time user. The critical one led to the constitution patch.

### Slide 19 · Implementation

We built P1 one story per pull request, PRs 64 to 70, checking each on the simulator. Tests grew
from 29 to 104, and four surprises were written back into research or the plan.

## Sebastian

### Slide 20 · The same cycle for P2 to P5

We then ran the same cycle four more times: one pull request for the spec artifacts, and one to
implement each slice.

### Slide 21 · P2, accounts and sync

P2 adds accounts and sync without changing recording, because P1 already had the outbox. The key
clarify answer: if two phones edit the same record, both versions stay until the user chooses.
The plan uses Supabase, where users can only read their own rows and every write is checked, and
we tested that cloud SQL with PGlite. It also uncovered a P1 bug, fixed in migration three and
research R23.

### Slide 22 · P3, history and library

P3 adds the History and Library tabs: browse, filter and correct past workouts, follow one
exercise, create your own exercises, and see how to perform each one on a body figure.
Corrections reuse the workout screens, so there's one set of rules. A stuck migration found on
the simulator was fixed with migration five.

## Diego

### Slide 23 · P4, progress

P4 shows progress: exercise graphs, weekly volume, a muscle map and a monthly report. It only
reads data, so there's no new table. Analyze caught that warm-ups couldn't be excluded, so the
query now counts only working sets. In our final review we also found the P4 spec had been
committed as a blank template, and we restored it in PR 85.

### Slide 24 · P5, goals and more

P5 adds goals, bodyweight, CSV export, reminders and warm-up sets. Its clarify round settled the
warm-up question: warm-ups built, and mobility and the Live Activity deferred and written down.
Its plan has our only Complexity Tracking entry, rebuilding a table because SQLite can't change a
check constraint.

## Sebastian

### Slide 25 · Live cloud

Finally, we connected a real Supabase project. Signing up in the app uploaded everything on the
phone: thirty workouts, settings, a custom exercise, a goal and two bodyweight readings.
*(optional)* A live test also checks that one user can never see another's data.

### Slide 26 · When building proved an artifact wrong, we fixed the artifact

Whenever building proved an artifact wrong, we fixed the artifact in the same pull request, not
just the code. This table shows examples from every slice. *(optional)* The full list is in
section eight of the report.

## Diego

### Slide 27 · Five slices, side by side

In total we wrote 24 user stories, 97 requirements and 44 research decisions. 171 of 172 tasks
are done and 206 tests pass. Every plan passed the Constitution Check, and every slice was
checked on the simulator.

### Slide 28 · Where it stands

What's still open is listed in the report: timing with a first-time user, a VoiceOver pass and an
airplane-mode run on a real iPhone, and the two features deferred in P5. Thanks for watching.
