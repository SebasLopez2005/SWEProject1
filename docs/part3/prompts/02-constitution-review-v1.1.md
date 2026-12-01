# Prompt 02 — constitution review, v1.0.0 → v1.1.0

- **Command:** `/speckit-constitution` (SpecKit 1.4.5), run from `apps/speckit` after a review pass.
- **Agent:** Claude Code, Claude Opus 5.5. Requested by Sebastian Lopez; awaiting Diego Bonilla's
  review on the pull request.
- **Date:** 2026-11-30.

## Full prompt

```text
Review constitution v1.0.0 before we write any spec. Check every principle against the design
sources it cites (SCOPE.md, CONTRACTS.md, TRAINING_REQUIREMENTS_DRAFT.md, ROUND_02_UI.md,
ROUND_02_CLAUDE.md) and against the SpecKit templates that will read it (spec-template.md,
plan-template.md, tasks-template.md). Look for: contradictions between sources, rules that are not
testable, rules a later command would ignore because of a template default, and anything the
assignment needs that is missing (build from scratch, fully working by December 4, 2026).
Amend the constitution to fix what you find, bump the version semantically, and list each
finding with the change it caused.
```

## Context added and why

| Context | Why |
| --- | --- |
| The SpecKit templates | The constitution only matters if the specify, plan and tasks commands obey it. Reading the templates showed where their defaults would override us. |
| The assignment's "from scratch" and deadline requirements | v1.0.0 governed the product but not how this project must be built and delivered. |

## Findings and changes

| # | Finding in v1.0.0 | Evidence | Change in v1.1.0 |
| --- | --- | --- | --- |
| 1 | **Contradiction.** Principle I made TR-01..TR-13 the baseline but also forbade everything `SCOPE.md` lists as out of scope, and `SCOPE.md` (Nov 4) excludes rest timers, bodyweight and templates with prescribed loads, which TR-01, TR-03 and TR-11 (Nov 8) require. | `SCOPE.md` "Nutrition, coaching … rest timers and bodyweight measurement are outside scope"; `TRAINING_REQUIREMENTS_DRAFT.md` TR-01, TR-03, TR-11 | Added a source-precedence order (newest wins) with that example, and restated the out-of-scope list without the superseded items. |
| 2 | **Template default would override us.** Principle VI requires automated tests, but `tasks-template.md` says tests are optional unless the spec requests them. | `tasks-template.md` line 12 | Principle VI now states that tests are requested for every feature and `/speckit-tasks` must generate them for domain, repository and sync layers. |
| 3 | **Missing rule.** Nothing stopped the agent from copying the Part 2 one-shot apps, but the assignment requires generating the app from scratch through SpecKit. | Assignment brief, "generate a full application from scratch, one more time" | New Principle VII: no code copied from `apps/claude` or `apps/chatgpt`. |
| 4 | **Missing delivery order.** The spec template asks for P1/P2/P3 priorities, and the deadline is fixed, but the constitution gave no product priority, so each spec would invent its own. | `spec-template.md` priorities; `TRAINING_REQUIREMENTS_DRAFT.md` suggested order; `BACKLOG.md` first sprint | Principle VII defines P1–P5 slices (offline recording first) and forbids starting a slice while an earlier one fails. |
| 5 | **Not testable.** "iOS-native compact density" had no measurable check. | Constitution review step 5 requires testable principles | Principle V now cites the UI-04 acceptance check (what must fit on screen at 100 % text). |
| 6 | **Missing contract.** The six user-visible save/upload states in `CONTRACTS.md` were not mentioned, so a spec could merge "saved" and "uploaded". | `CONTRACTS.md` "A user sees distinct …" | Principle II lists the six states. |
| 7 | **Unpinned data source.** The catalog revision, checksum and licence were only implied. | `TRAINING_REQUIREMENTS_DRAFT.md` "Proposed seed" | Principle I pins the Free Exercise DB revision and SHA-256 and keeps attribution. |
| 8 | **Unclear verification for device-only features.** Live Activity and notifications cannot be confirmed in the simulator. | Part 2 One Shot records | Principle VI: report them as unverified until run on an iPhone. |

## Version decision

MINOR (1.0.0 → 1.1.0): one new principle (VII) and expanded guidance in I, II, V and VI. Finding 1
narrows an out-of-scope list, but only to remove items that the same principle already named as
in scope (TR-01, TR-03, TR-11), so it resolves a contradiction rather than redefining the
principle. No other principle was removed or redefined.

## Considered and not changed

- **Naming the RPC functions in a principle** might over-constrain the plan, but `CONTRACTS.md`
  already fixes them, so the reference stays (now cited to its source).
- **Requiring both teammates to approve amendments** could slow us before the deadline; we kept it
  because the assignment grades PR review history.
