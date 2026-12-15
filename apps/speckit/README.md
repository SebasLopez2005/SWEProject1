# Fitness & Workout Log — SpecKit build (P1–P5)

An offline-first iPhone workout logger, rebuilt from the deliverable 1–2 design with
[GitHub SpecKit](https://github.com/github/spec-kit) for CS 3365 Project Assignment 3
(team: Sebastian Lopez and Diego Bonilla). Each slice has its own spec, plan, tasks and
implementation:

- **P1, recording with no account and no connection:**
  - ad hoc workouts;
  - routines with targets;
  - a rest countdown that survives closing the app;
  - saving a workout as a routine;
  - earlier dates;
  - kg/lb display;
  - text up to 200 %.
- **P2, accounts and cloud sync:**
  - optional sign-in;
  - exactly-once upload from the local outbox;
  - a paged change feed;
  - conflicts that keep both versions;
  - Supabase migrations with RLS.
- **P3, history and corrections:**
  - History and Library tabs;
  - editing or deleting finished workouts;
  - custom exercises;
  - "How to perform" with photos, steps and a male/female muscle figure.
- **P4, progress:**
  - per-exercise and weekly graphs;
  - an estimated muscle map;
  - a monthly report, all in Profile.
- **P5, goals and alerts:**
  - lift goals and optional bodyweight;
  - CSV export through the share sheet;
  - workout reminders and a rest-end alert;
  - warm-up sets.

- **After the course, weekly plan and widget link:**
  - Profile → Weekly plan assigns one routine per weekday (synced inside the settings record);
  - the Train tab shows today's planned routine;
  - `fitnesslog://start/today` starts today's routine, `fitnesslog://start/<routine id>` a
    specific one; an unfinished workout is resumed instead.

- **Over-the-air updates (EAS Update):**
  - production builds listen on the `production` channel; `runtimeVersion` uses the
    `fingerprint` policy, so an update only reaches builds with the same native code;
  - publish a JavaScript/asset change with `npm run update -- -m "what changed"` (loads the
    Supabase URL and publishable key from the EAS production environment);
  - native changes (new native packages, `app.json` plugin or permission changes, a new icon)
    still need `npx eas-cli@latest build -p ios --profile production --auto-submit`.

The source of truth for behaviour is the spec, not this README:

| Artifact | Path |
| --- | --- |
| Constitution | [.specify/memory/constitution.md](.specify/memory/constitution.md) |
| Spec, plan, research, data model, contracts, tasks | [specs/001](specs/001-offline-workout-recording/) · [002](specs/002-account-sync/) · [003](specs/003-history-library/) · [004](specs/004-progress/) · [005](specs/005-goals-export/) |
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

1. **The hosted project.** The team's project is `repwise-claude` (`chazdxtlttcotisfoopd`),
   reused from Part 2. Its old tables are archived in the `repwise_archive` schema. Put its URL
   and publishable key in `.env`. Check it with `LIVE_SUPABASE=1 npx vitest run tests/cloud/live.test.ts`.
   For a new project instead:
   - Apply the three files in `supabase/migrations/` in order (P2 sync, P3 exercise type,
     P5 goal and bodyweight types), with `npx supabase db push` or the SQL editor.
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

## Validating each slice

Each `specs/00N-*/quickstart.md` lists the automated checks and simulator scenarios. Results and
screenshots are in [docs/part3/evidence/](../../docs/part3/evidence/), with one folder per slice.

Notifications (P5) need the native module, so rebuild the development client after pulling
(`npx expo run:ios`). The first time reminders or the rest alert are turned on, iOS asks for
permission. Saying no leaves logging fully usable.

Development builds have a **Developer** section at the bottom of Settings. Its "Add 30 sample
workouts" button fills history for the SC-003 timing check. Both the section and the
generator are gated on `__DEV__`, so a release build has neither. Sample workouts are
ordinary local records, so use this only on a test device or simulator. Development builds also
log `[perf] set row shown as done N ms after the tap` to the Metro console.

## Project layout

```text
src/app/      Expo Router screens (tabs: Train, History, Library, Routines, Profile; workout, summary, picker, editors)
src/ui/       Shared components (set row, entry card, rest bar, kit)
src/state/    Session, scoped change bus, rest clock, sync provider, notifications provider
src/domain/   Pure logic: dates, units, formatting, validation, prefill, summary, rest
src/data/     SQLite driver port, schema (v1–v6), repository, outbox, history, progress, export
src/sync/     Sync engine, gateways (Supabase, development test server), remote apply
src/notifications/  Reminder and rest-alert scheduler
supabase/     Cloud migrations
tests/        Vitest suites (domain, repository, sync, cloud in PGlite, notifications)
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
