# Prompt 01 — constitution v1.0.0

- **Command:** `/speckit-constitution` (SpecKit 1.4.5, Claude Code skill), run from `apps/speckit`.
- **Agent:** Claude Code, Claude Opus 5.5 (`claude-opus-5-5`).
- **Date:** 2026-11-30.
- **Team:** Sebastian Lopez and Diego Bonilla.

## Full prompt (the `$ARGUMENTS` passed to the skill)

```text
Create the constitution for "Fitness & Workout Log", our CS3365 Project 3 app. It will be
rebuilt from scratch in apps/speckit with Spec-Driven Development. The product is already
designed; the constitution must make the agent follow that design instead of inventing a new one.

Ground every principle in these repository sources and cite them by path:
- docs/part2/design/SELECTED_STORIES.md and stories.json: 31 FW stories (101 initial points),
  with acceptance criteria. These are the functional baseline.
- docs/part2/design/TRAINING_REQUIREMENTS_DRAFT.md: TR-01..TR-13 planned training
  (routines with targets, rest timer, warm-ups, muscle map, reports, goals, export, bodyweight,
  reminders, Live Activity).
- docs/part2/design/ROUND_02_UI.md and ROUND_02_CLAUDE.md: UI-01..UI-05, TR-06A, TR-07A
  (dark graphite/champagne palette, Liquid Glass actions, iOS-native compact density,
  responsiveness, anatomical male/female body figure, "how to perform" guide).
- docs/part2/design/SCOPE.md and CONTRACTS.md: technology decisions, local transaction and sync
  protocol, storage/authorization, validation, presentation and device-effect contracts.
- docs/part2/design/diagrams/*.mmd (50 indexed Mermaid diagrams): architecture, navigation,
  data model, class and sequence diagrams.
- docs/part2/BACKLOG.md BL-06 and the One Shot experiment records: lessons learned
  (one form per set was too slow; oversized UI felt cheap; whole-app reloads made it laggy).

Non-negotiables to encode:
1. Offline-first durability: a set is confirmed only after one local SQLite transaction writes the
   record and its outbox operation; confirmed data survives force-quit.
2. Owner isolation and server integrity in Supabase: RLS default-deny, writes only through
   owner-checked RPCs, no service-role key in the client, idempotent operation receipts,
   conflicts preserve both versions (no last-write-wins).
3. Exact units and calendar dates: store the entered value and unit, convert with 2.20462,
   round only for display; workout dates are YYYY-MM-DD and weeks start Monday.
4. Fast, accessible logging: inline set rows with one check-mark, compact iOS-native layout,
   200 % text, screen-reader labels, non-colour cues, scoped re-computation of derived views.
5. Verification before claims: automated tests for domain rules, repository and sync; simulator
   checks for UI; report honestly what was not verified.

Stack (fixed by the design): Expo SDK + React Native + TypeScript + Expo Router, expo-sqlite,
Supabase Auth/Postgres/RLS/RPC, EAS Build to TestFlight (iOS first, Android-compatible source).

Workflow: we must show every improvement to SpecKit artifacts in pull requests, because the
course grades only the PR history. Each artifact change goes through a PR reviewed by the other
teammate. Keep a requirement-ID trail from spec to tasks to code to tests.

Ratification date is today (2026-11-30). Start at version 1.0.0.
```

## Context added and why

| Context | Why it was added |
| --- | --- |
| Paths to the deliverable 2 design | SpecKit fills the constitution from whatever it can infer. Without the paths it would describe a generic app and the specs would drift from our approved stories and diagrams. |
| Five non-negotiables | These are the failure modes we already saw or designed against in Part 2 (durability, isolation, units, lag, slow per-set forms). Writing them as principles lets `/speckit-plan` check them in its Constitution Check gate. |
| Fixed stack | Prevents the plan step from re-opening technology choices the team already made. |
| PR-only workflow | The assignment grades PR history; the constitution makes it a rule for every later step. |
