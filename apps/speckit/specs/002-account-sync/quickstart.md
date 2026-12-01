# Quickstart: validate P2 accounts and cloud sync

All paths are relative to `apps/speckit`.

## Automated checks

```bash
npm run typecheck && npm run lint && npm test
```

- **SQL tests.** `tests/cloud/*.test.ts` loads `supabase/migrations/*.sql` into PGlite and runs
  `apply_mutation` and `pull_changes` as two users (SC-201–SC-203).
- **Engine tests.** `tests/sync/*.test.ts` runs the engine against `FakeGateway` and against
  the PGlite gateway (SC-201, SC-202, SC-204, SC-205).

## Run with a real Supabase project (owner action)

1. Create or restore a Supabase project. The free tier is enough. The owner does this.
2. Apply the migration: `npx supabase db push`, or paste
   `supabase/migrations/20261201000000_p2_sync.sql` into the SQL editor.
3. Copy `.env.example` to `.env` and set `EXPO_PUBLIC_SUPABASE_URL` and
   `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. These are public values; never use the service-role
   key.
4. Rebuild: `LANG=en_US.UTF-8 npx expo run:ios --device "iPhone 17 Pro"`.

## Run with the local Supabase stack (no cloud)

```bash
npx supabase start   # needs Docker; prints the local API URL and publishable key
```

Put those two values in `.env` and rebuild.

## Run with the development test server (no backend)

In a development build: Settings → Account → Developer → **Use in-memory test server**. It
behaves like the cloud and is lost when the app reloads.

## Scenarios

| # | Scenario | Expected | Spec |
| --- | --- | --- | --- |
| 1 | No config: open Settings → Account | "Cloud sync isn't set up in this build"; logging works | FR-220 |
| 2 | Two workouts as device, then sign up | Both show "Uploaded"; Account shows 0 waiting | Story 1, SC-205 |
| 3 | Server unreachable, record a set | "Waiting to upload"; then "Uploaded" after the server returns | Story 2, SC-206 |
| 4 | Expire the session (dev: "Expire session") | "Needs sign-in"; nothing deleted | FR-211 |
| 5 | Dev: "Change on another phone" for a routine, then edit it here | "Needs attention"; both versions offered; choosing syncs | Story 3, SC-204 |
| 6 | Sign out with one change waiting | Warning with count; "Upload first" or "Discard and sign out" | Story 4 |
