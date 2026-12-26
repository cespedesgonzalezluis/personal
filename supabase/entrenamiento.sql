-- Personal One / Entrenamiento. Run ONLY in a development database first.
-- Isolated table; no changes to existing financial or health tables.
begin;
create table public.training_entries (
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  kind text not null check (kind in ('plan','record','template')),
  id text not null check (length(id) between 1 and 80),
  entry_date date,
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 32000),
  updated_at timestamptz not null default now(),
  primary key (user_id, kind, id),
  check ((kind = 'template' and entry_date is null) or (kind <> 'template' and entry_date is not null)),
  check (kind <> 'plan' or (extract(isodow from entry_date) between 1 and 5 and id = entry_date::text)),
  check (kind <> 'template' or id = 'weekly-template')
);
create index training_entries_user_date_idx on public.training_entries (user_id, entry_date desc, kind);
alter table public.training_entries enable row level security;
revoke all on table public.training_entries from public, anon, authenticated;
grant select, insert, update, delete on table public.training_entries to authenticated;
create policy training_select on public.training_entries for select to authenticated using ((select auth.uid()) = user_id);
create policy training_insert on public.training_entries for insert to authenticated with check ((select auth.uid()) = user_id);
create policy training_update on public.training_entries for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy training_delete on public.training_entries for delete to authenticated using ((select auth.uid()) = user_id);
commit;
