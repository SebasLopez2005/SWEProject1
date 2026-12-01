# Prompt 09 — implement P1 Phases 1–2 (Setup and Foundation)

- **Command:** `/speckit-implement` (SpecKit 1.4.5) on `specs/001-offline-workout-recording`,
  limited to Phase 1 (T001–T006) and Phase 2 (T007–T026).
- **Agent:** Claude Code, Claude Opus 5.5. Requested by Sebastian Lopez.
- **Date:** 2026-11-30 to 2026-12-01.

## Prompt

```text
/speckit-implement
Implement Phase 1 (Setup) and Phase 2 (Foundational) only, then stop at the Phase 2 checkpoint.
Write the Phase 2 tests first and confirm they fail. Mark each finished task [X] in tasks.md.
If the code has to differ from a task, update tasks.md (and plan.md if the structure changes) in
the same PR.
```

## Gate

`checklists/requirements.md`: 16/16 checked → PASS, so implementation proceeded.

## What was built

| Tasks | Result |
| --- | --- |
| T001–T004 | Expo SDK 58 app (`fitness-workout-log-speckit`, bundle `com.swiftlycr.fitnesslog.speckit`), Expo modules via `npx expo install`, strict TypeScript, ESLint (`expo lint`), Vitest for Node. |
| T005–T006 | `scripts/build-catalog.mjs` downloads the pinned Free Exercise DB, verifies SHA-256, assigns logging types and writes the 876-exercise asset. |
| T007–T010 | Tests written first; all four files failed before implementation (no modules). |
| T011–T021 | `SqlDriver` port with expo-sqlite and node:sqlite adapters, schema v1 for all ten tables, dates/units/validation, catalog seeding, outbox, scoped change bus, repository core with settings. |
| T022–T026 | Theme, UI kit with Liquid Glass and solid fallback, session provider with focus-gated `useScoped`, root stack with a unit-choice guard, native tabs with placeholders, unit onboarding. |

## Problems found while implementing, and how the artifacts were updated

| Problem | Fix | Artifact updated |
| --- | --- | --- |
| `npm install` failed with ERESOLVE (SDK 58 pins `react` 19.3.0; a transitive `react-dom` wants 19.3.1). | `.npmrc` with `legacy-peer-deps=true`; `expo install --check` reports all packages compatible. Vitest's `vite` peer then had to be installed explicitly. | research.md R1 |
| The logging-type rule sent Olympic lifts ("Hang Clean") and "Push Up to Side Plank" to seconds. Found by reviewing every rule match while running T006. | Removed "hang" from the rule; added the push-up to the overrides. Result: 650 weight and reps, 102 reps, 124 seconds. | research.md R6 |
| Native large titles need one stack per tab, so `(tabs)/train.tsx` could not have a header. | Tabs became `(tabs)/{train,routines,settings}/_layout.tsx` + `index.tsx`. | tasks.md T025, T041, T049, T052, T064, T069; plan.md structure |
| `/` had no route, so the app opened on "Unmatched Route". | Added `src/app/index.tsx`, which sends the lifter to the unit choice or the Train tab. | — (part of T025/T026) |
| A test expected 132.3 lb = 60.0104 kg; the correct value is 60.0103. | Fixed the test, not the code. | — |
| ESLint `react-hooks/refs`: a ref was written during render in `useScoped`. | Moved the write into an effect. | — |

## Checkpoint

See [evidence/p1/README.md](../evidence/p1/README.md): checks pass and the app opens to the unit
choice, then the tabs. One open item: the native large title does not render on the placeholder
screens (a standard title does); re-check in T041.
