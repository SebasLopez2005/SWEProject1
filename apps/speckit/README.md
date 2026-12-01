# Fitness & Workout Log — SpecKit build (P1)

An offline-first iPhone workout logger, rebuilt from the deliverable 1–2 design with
[GitHub SpecKit](https://github.com/github/spec-kit) for CS 3365 Project Assignment 3
(team: Sebastian Lopez and Diego Bonilla).

P1 records workouts on the phone with no account and no connection:

- ad hoc workouts;
- routines with targets;
- a rest countdown that survives closing the app;
- saving a finished workout as a routine and logging an earlier date;
- kg/lb display with a per-row unit switch;
- text up to 200 %.

Every change is written to a local outbox so that P2 can upload it once accounts exist.

The source of truth for behaviour is the spec, not this README:

| Artifact | Path |
| --- | --- |
| Constitution | [.specify/memory/constitution.md](.specify/memory/constitution.md) |
| Spec, plan, research, data model, contracts, tasks | [specs/001-offline-workout-recording/](specs/001-offline-workout-recording/) |
| Report, prompts and evidence | [../../docs/part3/](../../docs/part3/) |

## Requirements

- macOS with Xcode 26 and an iPhone 17 Pro simulator (iOS 26).
- Node 26. Repository tests use the built-in `node:sqlite`.
- CocoaPods.
- No Supabase project, API key or account is needed for P1. There is no `.env` file.

## Setup

```bash
cd apps/speckit
npm ci                 # .npmrc sets legacy-peer-deps (research.md R1)
npm run catalog:build  # optional: rebuilds the bundled catalog from the pinned source
```

`assets/catalog/exercises.json` is committed, so `catalog:build` is only needed to check or
regenerate it. The script downloads the pinned revision, verifies its SHA-256 and fails if
either differs.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run ios` | Builds and runs a development build on the simulator (loads JavaScript from Metro). |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | `expo lint` |
| `npm test` | Vitest: domain and repository tests. Repository tests run the same SQL on `node:sqlite`. |
| `npm run catalog:build` | Rebuilds the exercise catalog from the pinned Free Exercise DB revision. |

To run offline, use a release build. A development build cannot run without Metro.

```bash
LANG=en_US.UTF-8 npx expo run:ios --device "iPhone 17 Pro" --configuration Release
```

## Accounts and cloud sync (P2)

Sync is optional. Without configuration, the app works fully on the phone, and Settings →
Account says cloud sync isn't set up. There are three ways to give it a backend:

1. **A Supabase project, created by the owner.**
   - Apply `supabase/migrations/20261201000000_p2_sync.sql`, with `npx supabase db push` or the
     SQL editor.
   - Copy `.env.example` to `.env` and fill in `EXPO_PUBLIC_SUPABASE_URL` and
     `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
   - Rebuild.
2. **The local Supabase stack, using Docker and no cloud.**
   - Run `npx supabase start -x studio,imgproxy,storage-api,edge-runtime,logflare,vector,supavisor,realtime,postgres-meta,mailpit`.
     It applies the migration and prints a local API URL and publishable key.
   - Put those in `.env` and rebuild. The simulator reaches `127.0.0.1` on the Mac.
3. **The development test server.** In a development build, open Settings → Account →
   Developer → **Use in-memory test server**. It is lost on reload. It also has "Change on
   another phone" and "Expire session" buttons for demonstrating conflicts and sign-in
   recovery. Release builds do not include it.

**Security** (FR-218, FR-219):

- Only the public URL and the publishable key are read by the app. `.env` is git-ignored.
  Never put a service-role or secret key in it.
- The cloud denies by default. RLS lets each user read only their own rows, direct writes are
  revoked, and every write goes through `apply_mutation`, which checks `auth.uid()`, revisions,
  receipts and dates.

Cloud SQL is tested without any backend: `npm test` runs the migration in PGlite (Postgres in
WASM) as two users.

## Validating P1

Follow [quickstart.md](specs/001-offline-workout-recording/quickstart.md). It covers the
automated checks plus scenarios 1–10. Results and screenshots are in
[docs/part3/evidence/p1](../../docs/part3/evidence/p1/README.md).

Development builds have a **Developer** section at the bottom of Settings. Its "Add 30 sample
workouts" button fills history for the SC-003 timing check. Both the section and the
generator are gated on `__DEV__`, so a release build has neither. Sample workouts are
ordinary local records, so use this only on a test device or simulator. Development builds also
log `[perf] set row shown as done N ms after the tap` to the Metro console.

## Project layout

```text
src/app/      Expo Router screens (tabs: Train, Routines, Settings; workout, summary, picker, routine editor)
src/ui/       Shared components (set row, entry card, rest bar, kit)
src/state/    Session, scoped change bus, rest clock, dev timing
src/domain/   Pure logic: dates, units, formatting, validation, prefill, summary, rest
src/data/     SQLite driver port, schema, repository, outbox, catalog import, dev seed
tests/        Vitest suites (domain/ and repository/)
scripts/      Catalog builder
```

## Exercise catalog licence and attribution

The bundled catalog comes from **Free Exercise DB** by yuhonas,
<https://github.com/yuhonas/free-exercise-db>. It is released under the
[Unlicense](https://github.com/yuhonas/free-exercise-db/blob/main/LICENSE), which places it in
the public domain. Attribution is not required, but we give it here (Constitution I).

- Pinned revision: `f00c92c7dcf1216a928a52c3706c7ce8e2f71ed5`
- SHA-256 of the source file: `5bb747e3fc658f095a60dcbf6d53c96627acdcc6ffb6fffde86f7e26995d40bf`
- Exercises: 876, with stable IDs derived as UUIDv5 of the source ID (research.md R4)

The app uses names, muscles, equipment and instructions only. It ships no images from the
source.
