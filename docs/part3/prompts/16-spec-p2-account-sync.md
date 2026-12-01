# Prompt 16 — spec for P2, accounts and cloud sync

- **Command:** `/speckit-specify` (SpecKit 1.4.5), run from `apps/speckit` with constitution
  v1.1.1, after `create-new-feature.sh --short-name account-sync` made
  `specs/002-account-sync`.
- **Agent:** Claude Code, Claude Opus 5.5. Run without supervision overnight at Sebastian's
  request ("finish everything … use recommended").
- **Date:** 2026-12-01.

## Full prompt (the feature description)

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

## Context added and why

| Context | Why |
| --- | --- |
| CONTRACTS.md steps 1–8 by number | The sync protocol was already designed in deliverable 2. Citing the steps keeps the spec from inventing a different protocol. |
| P1 clarification 2 | P1 already promised that device data moves into the first account. P2 has to deliver that. |
| The six save states | The constitution requires them. Naming them makes the status requirement testable. |
| "No cloud project without the owner" | The owner was asleep and the constraints forbid charges and external changes without approval. The spec has to say how the slice works and is tested without a live project. |

## Clarify round (recommended answers taken)

The owner asked for the recommended option on every question, so the agent ran
`/speckit-clarify` and recorded its five questions with the recommended answers in `spec.md`
under "Session 2026-12-01":

| Question | Recommended answer (taken) |
| --- | --- |
| App without cloud configuration | Says "not configured". A dev-only in-memory test server is available for demos. |
| Device data on sign-out | Blocked while changes are pending, unless the lifter confirms discarding them. The phone returns to an empty device profile, and the account's records reappear on sign-in. |
| Which records sync in P2 | Workouts, routines, settings. Later slices add their own record types. |
| Conflicts for routines and settings | The same choice as workouts: keep this phone's or keep the cloud's. |
| When sync runs | Foreground, 2 s after a change, "Sync now", retries at 5/15/60 s while active. |
