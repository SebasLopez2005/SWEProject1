# Fitness & Workout Log Constitution

## Core Principles

### I. The Approved Design Is the Specification Baseline

The product was designed in Parts 1 and 2. Specs, plans and tasks MUST trace to it, not replace it.

- Functional scope is the 31 FW stories in `docs/part2/design/SELECTED_STORIES.md` and
  `stories.json`, the planned-training requirements TR-01..TR-13 in
  `TRAINING_REQUIREMENTS_DRAFT.md`, and the round 2 requirements UI-01..UI-05, TR-06A and
  TR-07A in `ROUND_02_UI.md` and `ROUND_02_CLAUDE.md`.
- Architecture, data, sync and validation rules come from `SCOPE.md`, `CONTRACTS.md` and the
  indexed Mermaid diagrams in `docs/part2/design/diagrams`.
- Every spec requirement and plan decision MUST cite the requirement IDs it serves. Every task
  MUST cite the requirement or success criterion it implements; setup and tooling tasks that
  serve no single requirement cite the plan or research decision that requires them instead.
- When sources disagree, the newer one wins, in this order: `ROUND_02_CLAUDE.md`
  (2026-11-11), `ROUND_02_UI.md`, `TRAINING_REQUIREMENTS_DRAFT.md` (2026-11-08), then
  `SCOPE.md` and `CONTRACTS.md` (2026-11-04). For example, TR-01 routines with set targets,
  TR-03 rest timers and TR-11 bodyweight replace the older `SCOPE.md` exclusions of prescribed
  loads, rest timers and bodyweight.
- A deliberate deviation MUST be written down in the feature's spec or plan with its reason. A
  silent change to scope is a defect.
- Still out of scope: nutrition, coaching, generated training plans, wearables, social features
  and payments. These MUST NOT be added.
- The exercise catalog is the Free Exercise DB (Unlicense) at the pinned revision
  `f00c92c7dcf1216a928a52c3706c7ce8e2f71ed5`, verified by the SHA-256 recorded in
  `TRAINING_REQUIREMENTS_DRAFT.md`, with source IDs and attribution kept.

Rationale: the course grades how the specs were refined from this baseline, and the baseline
already carries professor feedback.

### II. Offline-First Durability (NON-NEGOTIABLE)

- The on-device SQLite database is the runtime source of truth. Recording a set MUST NOT need a
  network round trip.
- Every confirmed change MUST be one SQLite transaction that writes the full aggregate and an
  immutable outbox operation (operation ID, base revision, schema version, timezone).
- The UI MUST confirm only after that transaction commits. A storage failure rolls back and keeps
  the entered values for retry.
- A confirmed set MUST survive force-quit and reopen, including an unfinished workout.
- Each account has its own local partition. One account's data MUST never merge into another's.
- Saving and uploading are reported separately. The UI MUST use the six states from
  `CONTRACTS.md`: saved on this device, waiting to upload, uploaded, needs sign-in, needs
  attention and not saved. Being online never implies "uploaded".

Rationale: losing a logged set is the failure users cannot forgive (FW-07, FW-09, BL-01).

### III. Owner Isolation and Server Integrity

- Supabase tables are default-deny with RLS. Clients MUST NOT insert, update or delete tables
  directly; writes go through owner-checked RPC functions (`apply_mutation` and `pull_changes`
  in `CONTRACTS.md`).
- The server MUST derive the owner from `auth.uid()`, never from a client-supplied owner ID.
- The same owner and operation ID with the same payload MUST return the original receipt; reuse
  with a different payload MUST be rejected. A retry never creates a duplicate record.
- Conflicts MUST preserve both versions for an explicit user choice. Last-write-wins is forbidden.
- Only the publishable key may ship in the app. Service-role or secret keys MUST NOT appear in
  client code, the repository or logs. `.env.example` holds placeholders only.

Rationale: privacy and integrity are explicit quality goals in `SCOPE.md` and `CONTRACTS.md`.

### IV. Exact Units, Dates and Derived Numbers

- Store the weight exactly as entered with its unit. Convert with 1 kg = 2.20462 lb, aggregate
  unrounded values, and round only what is displayed (one decimal).
- Changing the display unit MUST NOT rewrite stored values. Changing an entry's unit requires an
  explicit convert-or-keep choice.
- Workout dates are calendar strings `YYYY-MM-DD`, independent of timezone changes. Future dates
  are rejected. Weeks start on Monday.
- Weighted, reps-only and timed sets stay distinct types; a used exercise type is immutable.
- History, previous performance, graphs, reports, goals and the muscle map MUST read the same
  current records, so a correction or deletion changes all of them.

Rationale: FW-10, FW-30 and FW-31 failures would make progress numbers untrustworthy.

### V. Fast, Native and Accessible Logging

- Logging a set is one inline row: editable weight, reps and optional RIR with a single
  check-mark (BL-06). Opening a separate form per set is not acceptable.
- The interface follows the round 2 look: graphite canvas, charcoal surfaces, champagne
  accents, native large titles and tab bar, Liquid Glass on enabled actions with a solid
  fallback (UI-01, UI-02).
- Density is measured by the UI-04 checks: at 100 % text on an iPhone 17 Pro, the Train screen
  shows the date, status, start actions and at least two routines without scrolling, and an
  active workout shows at least two complete set rows per exercise.
- Derived views MUST recompute only when they are visible and the records they read changed.
  Upload acknowledgements MUST NOT redraw data screens (UI-05).
- Every screen MUST work at 200 % text, with screen-reader labels, 44 pt touch targets and a
  non-colour alternative (text or list) for every chart, map and status.

Rationale: the One Shot experiments showed that per-set forms, oversized layouts and whole-app
reloads made a correct app feel slow and cheap.

### VI. Verified Before Claimed

- Domain rules, repository transactions and the sync protocol MUST have automated tests (Vitest),
  with repository tests running the same SQL as the device.
- Tests are therefore requested for every feature: `/speckit-tasks` MUST generate test tasks for
  these layers, overriding the template's "tests are optional" default. UI-only tasks use
  simulator acceptance checks instead.
- Backend tests MUST cover owner isolation, idempotent retry and conflict preservation against a
  local Supabase stack before any change to RPCs or RLS is merged.
- UI acceptance checks are exercised in the iOS simulator (native build) and recorded with
  screenshots.
- Reports MUST state what was not verified. A task is done only when its acceptance check passed.
  Checks that need a physical iPhone (Live Activity, notifications) are reported as unverified
  until run on a device.

Rationale: honest evidence is what the course grades and what the team can defend in the demo.

### VII. Built From Specs, Delivered in Priority Slices

- The app is generated from scratch from SpecKit artifacts. Code MUST NOT be copied from the
  Part 2 one-shot apps (`apps/claude`, `apps/chatgpt`). Only the design documents and the pinned
  catalog data are inputs.
- Features are specified and built in this priority order, each slice demonstrable on its own:
  P1 recording a workout offline (logging, routines with targets, finish and resume);
  P2 sync and accounts; P3 history, corrections and exercise library with the form guide;
  P4 progress, muscle map and reports; P5 goals, export, bodyweight, reminders and Live Activity.
- A later slice MUST NOT start implementation while an earlier slice fails its acceptance checks.
  If time runs out, the unbuilt slices are reported as gaps rather than shipped half-working.

Rationale: the assignment requires a fully working system by December 4, 2026, built through
SpecKit; ordering follows the training draft and the backlog's first sprint (durable recording
before anything that reads it).

## Technology and Security Constraints

- **Stack (fixed by `SCOPE.md`):** Expo SDK with React Native, TypeScript (strict) and Expo
  Router; `expo-sqlite` locally; Supabase Auth, PostgreSQL, RLS and RPC as the backend. No extra
  application server.
- **Distribution:** EAS Build and Submit to TestFlight. iOS is the release target; the source
  stays Android-compatible.
- **Dependencies:** pin exact versions compatible with the chosen Expo SDK. Licences of bundled
  data and media MUST be recorded (exercise catalog and figure library).
- **Secrets:** environment values come from EAS environments or an untracked `.env.local`.
  Development shortcuts (for example a device-only profile) MUST be explicitly gated so they
  cannot become production behaviour.
- **Cost:** use free tiers. Any paid service needs the team's written agreement first.

## Development Workflow

- Follow the SpecKit flow per feature: `/speckit-specify` → `/speckit-clarify` →
  `/speckit-plan` → `/speckit-tasks` → `/speckit-analyze` → `/speckit-implement`.
- Every change to a SpecKit artifact (constitution, spec, plan, research, data model, contracts,
  tasks) lands through its own pull request. Generated defaults and our edits go in separate
  commits so the diff shows what we changed and why.
- The exact prompt and the context added for each command are saved under `docs/part3/prompts`.
- Each pull request is reviewed by the other teammate (Sebastian Lopez or Diego Bonilla) before
  merge. Merges keep history (no squash).
- Code that diverges from its tasks requires updating the tasks (or spec) in the same PR;
  hand-patching code without changing the artifacts is not allowed.

## Governance

- This constitution overrides other practices for `apps/speckit`. The plan's Constitution Check
  MUST pass, or each violation MUST be justified in the plan's Complexity Tracking table.
- Amendments are made with `/speckit-constitution` in a dedicated pull request that explains the
  change, approved by both teammates.
- Versioning is semantic: MAJOR for removing or redefining a principle, MINOR for a new principle
  or materially expanded guidance, PATCH for wording and clarifications.
- Every PR review checks the changed artifacts against these principles.

**Version**: 1.1.1 | **Ratified**: 2026-11-30 | **Last Amended**: 2026-11-30
