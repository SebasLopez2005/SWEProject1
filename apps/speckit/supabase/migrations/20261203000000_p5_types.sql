-- P5 (specs/005-goals-export, research R38): goals and bodyweight readings become sync record
-- types. The bodyweight target and reminder preferences travel inside the settings record, so
-- no other change is needed; apply_mutation already reads accepted types from this table.
insert into public.sync_aggregate_type (name) values ('goal'), ('bodyweight') on conflict do nothing;
