# Prompt 05 — plan for P1

- **Command:** `/speckit-plan` (SpecKit 1.4.5) on `specs/001-offline-workout-recording`, after
  the clarify round.
- **Agent:** Claude Code, Claude Opus 5.5. Requested by Sebastian Lopez.
- **Date:** 2026-11-30.

## Full prompt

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

## Context added and why

| Context | Why |
| --- | --- |
| "Check current package versions" | The plan template asks for versions; guessing would date the plan. We queried npm: Expo 58.1.0 is stable, 59 is only a canary. |
| `CONTRACTS.md` and the two data-model diagrams | They already define the transaction, outbox, validation and ownership rules; the plan reduces them to P1 rather than reinventing them. |
| Same-SQL testing | Without it the plan would mock the database and the durability requirement could not be tested automatically. |
| Clarification 2 | It changes the storage design now (an `owner_id` that can be reassigned once), even though accounts come in P2. |
| UI-05 lag lesson | Leads to scoped change events (research R9) instead of a global refresh. |

## What the plan produced

| Artifact | Contents |
| --- | --- |
| `plan.md` | Technical context, a seven-row Constitution Check (pre- and post-design, all pass, no complexity to justify), project structure for `apps/speckit`. |
| `research.md` | 12 decisions with rationale and rejected alternatives: SDK 58, exclusive SQLite transactions, `SqlDriver` port with a `node:sqlite` test adapter, UUID v4/v5 IDs, outbox and device owner, catalog build and logging-type rule, integer tenths for weights, deadline-based rest timer, scoped change events, in-app text scale, Liquid Glass with solid fallback, test strategy. |
| `data-model.md` | Tables, fields and validation for profile, settings, exercise, workout, entry, set row, routine, device state and outbox; state machines for workout, set and rest. |
| `contracts/` | Repository methods with errors and change scopes; JSON Schema for outbox operations (validated); screen and route map. |
| `quickstart.md` | Setup, automated checks and ten simulator scenarios mapped to success criteria. |

## Verification done during planning

- `npm view` for Expo, Expo Router, expo-sqlite, expo-crypto, React Native, React, Vitest.
- Unpacked expo-sqlite 58.0.18 and expo-crypto 58.0.9 to confirm `withExclusiveTransactionAsync`
  and `randomUUID` exist.
- Ran `node:sqlite` on Node 26.3 (SQLite 3.53.2) to confirm the test adapter is possible.
- Parsed the outbox JSON Schema.
