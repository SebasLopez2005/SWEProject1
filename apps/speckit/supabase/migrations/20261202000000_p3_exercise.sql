-- T203 — P3 custom exercises sync as a new record type (specs/003-history-library, research R27).
-- Accepted types move into a table so later slices add a row instead of replacing the function.

create table public.sync_aggregate_type (name text primary key);
insert into public.sync_aggregate_type (name) values ('workout'), ('routine'), ('settings'), ('exercise');
alter table public.sync_aggregate_type enable row level security;
revoke all on public.sync_aggregate_type from public, anon, authenticated;

alter table public.sync_record drop constraint sync_record_aggregate_type_check;
alter table public.sync_record add constraint sync_record_aggregate_type_fkey
  foreign key (aggregate_type) references public.sync_aggregate_type (name);

create or replace function public.apply_mutation(op jsonb)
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

  if agg_type is null or not exists (select 1 from public.sync_aggregate_type t where t.name = agg_type) then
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

revoke all on function public.apply_mutation(jsonb) from public, anon;
grant execute on function public.apply_mutation(jsonb) to authenticated;
