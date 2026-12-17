-- 0006: row level security on every public table + clinic-scoped policies.
-- "clinic match" = clinic_id = public.current_clinic_id().
-- Service role bypasses RLS (used only by server code in src/lib/supabase/admin.js).

alter table public.clinics enable row level security;
alter table public.profiles enable row level security;
alter table public.patients enable row level security;
alter table public.visit_notes enable row level security;
alter table public.memory_items enable row level security;
alter table public.memory_revisions enable row level security;
alter table public.follow_ups enable row level security;
alter table public.chat_sessions enable row level security;
alter table public.chat_messages enable row level security;
alter table public.audit_logs enable row level security;
alter table public.app_migrations enable row level security;

-- Remove policies left over from the old schema so only the policies below apply.
do $$
declare
  p record;
begin
  for p in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'profiles'
  loop
    execute format('drop policy if exists %I on public.profiles', p.policyname);
  end loop;
end;
$$;

-- Anonymous visitors never touch clinical tables.
revoke all on public.clinics, public.profiles, public.patients, public.visit_notes,
  public.memory_items, public.memory_revisions, public.follow_ups, public.chat_sessions,
  public.chat_messages, public.audit_logs from anon;
-- app_migrations: no client access at all.
revoke all on public.app_migrations from anon, authenticated;

-- ---------------------------------------------------------------- clinics
drop policy if exists clinics_select on public.clinics;
create policy clinics_select on public.clinics
  for select to authenticated
  using (id = public.current_clinic_id());

drop policy if exists clinics_update_admin on public.clinics;
create policy clinics_update_admin on public.clinics
  for update to authenticated
  using (id = public.current_clinic_id() and public.current_app_role() = 'admin')
  with check (id = public.current_clinic_id() and public.current_app_role() = 'admin');

-- --------------------------------------------------------------- profiles
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated
  using (id = auth.uid() or clinic_id = public.current_clinic_id());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists profiles_update_admin on public.profiles;
create policy profiles_update_admin on public.profiles
  for update to authenticated
  using (clinic_id = public.current_clinic_id() and public.current_app_role() = 'admin')
  with check (clinic_id = public.current_clinic_id() and public.current_app_role() = 'admin');

-- Column guard: clients can never move a profile between clinics, and only a
-- same-clinic admin may change role / is_active / onboarded_at. Service role
-- and direct SQL (auth.uid() is null) are not restricted.
create or replace function public.guard_profile_update()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if auth.uid() is null then
    return new;
  end if;

  if new.clinic_id is distinct from old.clinic_id then
    raise exception 'clinic_id cannot be changed from the client' using errcode = '42501';
  end if;

  if (
    new.role is distinct from old.role
    or new.is_active is distinct from old.is_active
    or new.onboarded_at is distinct from old.onboarded_at
  ) and not (
    public.current_app_role() = 'admin' and old.clinic_id = public.current_clinic_id()
  ) then
    raise exception 'only a clinic admin can change role, status or onboarding state'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists guard_profile_update on public.profiles;
create trigger guard_profile_update
  before update on public.profiles
  for each row execute function public.guard_profile_update();

-- --------------------------------------------------------------- patients
drop policy if exists patients_select on public.patients;
create policy patients_select on public.patients
  for select to authenticated
  using (clinic_id = public.current_clinic_id());

drop policy if exists patients_insert on public.patients;
create policy patients_insert on public.patients
  for insert to authenticated
  with check (clinic_id = public.current_clinic_id());

drop policy if exists patients_update on public.patients;
create policy patients_update on public.patients
  for update to authenticated
  using (clinic_id = public.current_clinic_id())
  with check (clinic_id = public.current_clinic_id());

-- ------------------------------------------------------------ visit_notes
drop policy if exists visit_notes_select on public.visit_notes;
create policy visit_notes_select on public.visit_notes
  for select to authenticated
  using (clinic_id = public.current_clinic_id());

drop policy if exists visit_notes_insert on public.visit_notes;
create policy visit_notes_insert on public.visit_notes
  for insert to authenticated
  with check (clinic_id = public.current_clinic_id() and author_id = auth.uid());

drop policy if exists visit_notes_update on public.visit_notes;
create policy visit_notes_update on public.visit_notes
  for update to authenticated
  using (clinic_id = public.current_clinic_id())
  with check (clinic_id = public.current_clinic_id());

-- ----------------------------------------------------------- memory_items
drop policy if exists memory_items_select on public.memory_items;
create policy memory_items_select on public.memory_items
  for select to authenticated
  using (clinic_id = public.current_clinic_id());

drop policy if exists memory_items_insert on public.memory_items;
create policy memory_items_insert on public.memory_items
  for insert to authenticated
  with check (clinic_id = public.current_clinic_id());

drop policy if exists memory_items_update on public.memory_items;
create policy memory_items_update on public.memory_items
  for update to authenticated
  using (clinic_id = public.current_clinic_id())
  with check (clinic_id = public.current_clinic_id());

-- -------------------------------------------------------- memory_revisions
-- Append-only: select + insert only.
drop policy if exists memory_revisions_select on public.memory_revisions;
create policy memory_revisions_select on public.memory_revisions
  for select to authenticated
  using (clinic_id = public.current_clinic_id());

drop policy if exists memory_revisions_insert on public.memory_revisions;
create policy memory_revisions_insert on public.memory_revisions
  for insert to authenticated
  with check (clinic_id = public.current_clinic_id());

-- -------------------------------------------------------------- follow_ups
drop policy if exists follow_ups_select on public.follow_ups;
create policy follow_ups_select on public.follow_ups
  for select to authenticated
  using (clinic_id = public.current_clinic_id());

drop policy if exists follow_ups_insert on public.follow_ups;
create policy follow_ups_insert on public.follow_ups
  for insert to authenticated
  with check (clinic_id = public.current_clinic_id());

drop policy if exists follow_ups_update on public.follow_ups;
create policy follow_ups_update on public.follow_ups
  for update to authenticated
  using (clinic_id = public.current_clinic_id())
  with check (clinic_id = public.current_clinic_id());

-- ----------------------------------------------------------- chat_sessions
drop policy if exists chat_sessions_select on public.chat_sessions;
create policy chat_sessions_select on public.chat_sessions
  for select to authenticated
  using (clinic_id = public.current_clinic_id());

drop policy if exists chat_sessions_insert on public.chat_sessions;
create policy chat_sessions_insert on public.chat_sessions
  for insert to authenticated
  with check (clinic_id = public.current_clinic_id());

drop policy if exists chat_sessions_update on public.chat_sessions;
create policy chat_sessions_update on public.chat_sessions
  for update to authenticated
  using (clinic_id = public.current_clinic_id())
  with check (clinic_id = public.current_clinic_id());

drop policy if exists chat_sessions_delete on public.chat_sessions;
create policy chat_sessions_delete on public.chat_sessions
  for delete to authenticated
  using (clinic_id = public.current_clinic_id());

-- ----------------------------------------------------------- chat_messages
drop policy if exists chat_messages_select on public.chat_messages;
create policy chat_messages_select on public.chat_messages
  for select to authenticated
  using (clinic_id = public.current_clinic_id());

drop policy if exists chat_messages_insert on public.chat_messages;
create policy chat_messages_insert on public.chat_messages
  for insert to authenticated
  with check (clinic_id = public.current_clinic_id());

-- -------------------------------------------------------------- audit_logs
-- Append-only: select + insert (as yourself) only.
drop policy if exists audit_logs_select on public.audit_logs;
create policy audit_logs_select on public.audit_logs
  for select to authenticated
  using (clinic_id = public.current_clinic_id());

drop policy if exists audit_logs_insert on public.audit_logs;
create policy audit_logs_insert on public.audit_logs
  for insert to authenticated
  with check (clinic_id = public.current_clinic_id() and actor_id = auth.uid());

-- ------------------------------------------------------------ app_migrations
-- RLS enabled with no policies: no client access (Management API / service role only).
