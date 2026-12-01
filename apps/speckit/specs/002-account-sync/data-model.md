# Data Model: Accounts and Cloud Sync (P2)

This extends [P1's data model](../001-offline-workout-recording/data-model.md). Nothing in P1's
tables changes meaning.

## Phone (SQLite migration v2)

### sync_record

The last cloud revision this phone knows for one aggregate.

| Field | Type | Rules |
| --- | --- | --- |
| owner_id | text | Account id |
| aggregate_type | text | `workout`, `routine` or `settings` |
| aggregate_id | text | UUID; for settings, the account id |
| server_revision | integer | ≥ 0. Set on every acknowledgement or applied remote change. |

The primary key is (owner_id, aggregate_type, aggregate_id).

### sync_conflict

One unresolved disagreement (FR-214).

| Field | Type | Rules |
| --- | --- | --- |
| owner_id, aggregate_type, aggregate_id | text | Primary key |
| kind | text | `revision`, `active` or `rejected` |
| reason | text | Shown to the lifter, e.g. "Changed on another phone" |
| remote_payload | text (JSON) or null | The cloud snapshot, when there is one |
| remote_revision | integer or null | |
| remote_deleted | integer 0/1 | |
| created_at | integer | epoch ms |

### sync_state

One row per owner.

| Field | Type | Rules |
| --- | --- | --- |
| owner_id | text | Primary key |
| cursor | integer | The last applied feed `seq`; starts at 0 |
| last_synced_at | integer or null | The last fully successful run |
| status | text | `idle`, `syncing`, `offline`, `needs_sign_in` or `error` |
| last_error | text or null | |

### profile (existing, new meaning)

- `owner_kind = account` while signed in. `owner_id` is the account's UUID.
- A new column `account_email` holds the signed-in email, for display.

### Status of one record (derived, FR-216)

The first rule that matches decides the status:

1. A `sync_conflict` row exists → **needs attention**.
2. The owner is `device` → **saved on this device**.
3. `sync_state.status = needs_sign_in` and outbox rows exist → **needs sign-in**.
4. Outbox rows exist for the aggregate → **waiting to upload**.
5. Otherwise → **uploaded**.

**Not saved** stays a property of a failed local write (P1 FR-012). It is shown at the editor,
never stored.

## Cloud (Postgres, `supabase/migrations/20261201000000_p2_sync.sql`)

### public.sync_record

| Column | Type | Rules |
| --- | --- | --- |
| owner_id | uuid | References `auth.users(id)` on delete cascade |
| aggregate_type | text | Check: `workout`, `routine` or `settings` |
| aggregate_id | text | |
| revision | integer | ≥ 1 |
| payload | jsonb | Object |
| deleted | boolean | Default false |
| updated_at | timestamptz | Default now() |

- Primary key: (owner_id, aggregate_type, aggregate_id).
- A partial unique index allows one active workout per owner:
  `(owner_id) where aggregate_type = 'workout' and not deleted and payload->>'state' = 'active'`.

### public.sync_receipt

| Column | Type |
| --- | --- |
| owner_id | uuid |
| operation_id | uuid |
| payload_hash | text (md5 of the canonical op without the id) |
| result | jsonb |
| created_at | timestamptz |

The primary key is (owner_id, operation_id).

### public.sync_change

| Column | Type |
| --- | --- |
| seq | bigint identity |
| owner_id | uuid |
| aggregate_type | text |
| aggregate_id | text |
| revision | integer |
| deleted | boolean |
| payload | jsonb |
| changed_at | timestamptz |

Index: (owner_id, seq).

### Access

- All three tables: RLS enabled. One policy, `select` for `authenticated` where
  `owner_id = auth.uid()`. No insert, update or delete grants for `anon` or `authenticated`.
- `apply_mutation(jsonb)`: `SECURITY DEFINER` with `search_path = ''`. Execute is granted to
  `authenticated` only, and revoked from `public` and `anon`.
- `pull_changes(bigint, int)`: `SECURITY INVOKER`. Execute is granted to `authenticated`.

## State transitions (one aggregate on one phone)

```text
clean ──local change──▶ waiting ──ack──▶ clean (server_revision = r)
waiting ──conflict / rejected──▶ attention ──keep cloud──▶ clean (local = cloud)
                                         └─keep phone──▶ waiting (rebased, or a workout copy)
clean ──remote change r' > server_revision──▶ clean (local = remote, server_revision = r')
waiting ──remote change──▶ waiting (not applied; the upload will detect the conflict)
```
