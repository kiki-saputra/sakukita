-- SakuKita, one versioned snapshot per authenticated owner.
begin;
create table if not exists public.sakukita_data (
  owner uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  revision integer not null default 1 check (revision > 0),
  payload jsonb not null check (jsonb_typeof(payload)='object'),
  updated_at timestamptz not null default now()
);
alter table public.sakukita_data enable row level security;
revoke all on public.sakukita_data from public, anon, authenticated;
grant select on public.sakukita_data to authenticated;
grant insert (owner, payload), update (payload) on public.sakukita_data to authenticated;
drop policy if exists sakukita_owner on public.sakukita_data;
create policy sakukita_owner on public.sakukita_data for all to authenticated
 using (owner=(select auth.uid()))
 with check (owner=(select auth.uid()));
create or replace function public.sakukita_next_revision() returns trigger
 language plpgsql set search_path='' as $$
begin
 new.revision := old.revision + 1;
 new.updated_at := now();
 return new;
end;
$$;
drop trigger if exists sakukita_revision on public.sakukita_data;
create trigger sakukita_revision before update on public.sakukita_data
 for each row execute function public.sakukita_next_revision();
commit;
