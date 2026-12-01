-- T104 — P2 cloud schema (specs/002-account-sync/data-model.md, research R15–R17).
-- One owner-scoped snapshot per aggregate, idempotency receipts and an ordered change feed.
-- Clients may only SELECT their own rows; every write goes through apply_mutation.

create table public.sync_record (
  owner_id uuid not null references auth.users (id) on delete cascade,
  aggregate_type text not null check (aggregate_type in ('workout', 'routine', 'settings')),
  aggregate_id text not null check (length(aggregate_id) between 1 and 100),
  revision integer not null check (revision >= 1),
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  deleted boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (owner_id, aggregate_type, aggregate_id)
);

-- One active workout per owner (SCOPE clarification); a second one is reported as a conflict.
create unique index sync_record_one_active on public.sync_record (owner_id)
  where aggregate_type = 'workout' and not deleted and payload ->> 'state' = 'active';

create table public.sync_receipt (
  owner_id uuid not null references auth.users (id) on delete cascade,
  operation_id uuid not null,
  payload_hash text not null,
  result jsonb not null,
  created_at timestamptz not null default now(),
  primary key (owner_id, operation_id)
);

create table public.sync_change (
  seq bigint generated always as identity primary key,
  owner_id uuid not null references auth.users (id) on delete cascade,
  aggregate_type text not null,
  aggregate_id text not null,
  revision integer not null,
  deleted boolean not null,
  payload jsonb,
  changed_at timestamptz not null default now()
);
create index sync_change_owner_seq on public.sync_change (owner_id, seq);

-- Default deny: RLS on, read-own-rows only, no direct writes for app roles (FR-218).
alter table public.sync_record enable row level security;
alter table public.sync_receipt enable row level security;
alter table public.sync_change enable row level security;

create policy "read own records" on public.sync_record
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "read own receipts" on public.sync_receipt
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "read own changes" on public.sync_change
  for select to authenticated using (owner_id = (select auth.uid()));

revoke all on public.sync_record, public.sync_receipt, public.sync_change from public, anon, authenticated;
grant select on public.sync_record, public.sync_receipt, public.sync_change to authenticated;

-- apply_mutation: the only write path (research R16, CONTRACTS.md sync steps 4–5).
create function public.apply_mutation(op jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  op_id uuid;
  agg_type text := op ->> 'aggregateType';
  agg_id text := op ->> 'aggregateId';
  base integer;
  body jsonb := op -> 'payload';
  op_hash text;
  is_deleted boolean;
  tz text := coalesce(op ->> 'timezone', 'UTC');
  receipt record;
  cur record;
  cur_rev integer := 0;
  new_rev integer;
  result jsonb;
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  begin
    op_id := (op ->> 'operationId')::uuid;
    base := coalesce((op ->> 'baseRevision')::integer, 0);
  exception when others then
    return jsonb_build_object('status', 'rejected', 'reason', 'invalid_operation');
  end;
  if op_id is null then
    return jsonb_build_object('status', 'rejected', 'reason', 'invalid_operation');
  end if;

  -- Serialise one owner's mutations so feed order equals commit order for that owner (R17).
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text, 0));

  op_hash := pg_catalog.md5((op - 'operationId')::text);
  select * into receipt from public.sync_receipt r where r.owner_id = uid and r.operation_id = op_id;
  if found then
    if receipt.payload_hash <> op_hash then
      return jsonb_build_object('status', 'rejected', 'reason', 'operation_reused');
    end if;
    if receipt.result ->> 'status' = 'applied' then
      return jsonb_set(receipt.result, '{status}', '"duplicate"');
    end if;
    return receipt.result;
  end if;

  is_deleted := coalesce((body ->> 'deleted')::boolean, false);

  if agg_type is null or agg_type not in ('workout', 'routine', 'settings') then
    result := jsonb_build_object('status', 'rejected', 'reason', 'unknown_type');
  elsif coalesce((op ->> 'schemaVersion')::integer, 0) <> 1 then
    result := jsonb_build_object('status', 'rejected', 'reason', 'unsupported_schema');
  elsif body is null or jsonb_typeof(body) <> 'object' or agg_id is null or agg_id = '' then
    result := jsonb_build_object('status', 'rejected', 'reason', 'invalid_payload');
  elsif agg_type = 'workout' and not is_deleted and body ? 'workoutDate'
        and (body ->> 'workoutDate')::date > (pg_catalog.now() at time zone
              (case when exists (select 1 from pg_catalog.pg_timezone_names t where t.name = tz) then tz else 'UTC' end))::date then
    result := jsonb_build_object('status', 'rejected', 'reason', 'future_date');
  else
    select r.revision, r.payload, r.deleted into cur
      from public.sync_record r
     where r.owner_id = uid and r.aggregate_type = agg_type and r.aggregate_id = agg_id
     for update;
    if found then
      cur_rev := cur.revision;
    end if;

    if base <> cur_rev then
      result := jsonb_build_object('status', 'conflict', 'kind', 'revision', 'revision', cur_rev,
                                   'payload', cur.payload, 'deleted', coalesce(cur.deleted, false));
    elsif agg_type = 'workout' and not is_deleted and body ->> 'state' = 'active'
          and exists (select 1 from public.sync_record o
                       where o.owner_id = uid and o.aggregate_type = 'workout' and o.aggregate_id <> agg_id
                         and not o.deleted and o.payload ->> 'state' = 'active') then
      result := jsonb_build_object('status', 'conflict', 'kind', 'active', 'revision', cur_rev,
                                   'payload', cur.payload, 'deleted', coalesce(cur.deleted, false));
    else
      new_rev := cur_rev + 1;
      insert into public.sync_record as r (owner_id, aggregate_type, aggregate_id, revision, payload, deleted, updated_at)
      values (uid, agg_type, agg_id, new_rev, body, is_deleted, pg_catalog.now())
      on conflict (owner_id, aggregate_type, aggregate_id) do update
        set revision = excluded.revision, payload = excluded.payload, deleted = excluded.deleted, updated_at = excluded.updated_at;
      insert into public.sync_change (owner_id, aggregate_type, aggregate_id, revision, deleted, payload)
      values (uid, agg_type, agg_id, new_rev, is_deleted, case when is_deleted then null else body end);
      result := jsonb_build_object('status', 'applied', 'revision', new_rev);
    end if;
  end if;

  insert into public.sync_receipt (owner_id, operation_id, payload_hash, result)
  values (uid, op_id, op_hash, result);
  return result;
end;
$$;

-- pull_changes: the caller's feed after a cursor; RLS applies (security invoker, R17).
create function public.pull_changes(after_seq bigint default 0, max_rows integer default 200)
returns table (seq bigint, aggregate_type text, aggregate_id text, revision integer, deleted boolean, payload jsonb)
language sql
stable
security invoker
set search_path = ''
as $$
  select c.seq, c.aggregate_type, c.aggregate_id, c.revision, c.deleted, c.payload
    from public.sync_change c
   where c.owner_id = (select auth.uid()) and c.seq > after_seq
   order by c.seq
   limit least(greatest(max_rows, 1), 1000);
$$;

revoke all on function public.apply_mutation(jsonb) from public, anon;
revoke all on function public.pull_changes(bigint, integer) from public, anon;
grant execute on function public.apply_mutation(jsonb) to authenticated;
grant execute on function public.pull_changes(bigint, integer) to authenticated;
