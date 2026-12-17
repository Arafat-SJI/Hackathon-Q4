-- 0001: extensions, shared helper functions, 'nurse' role value.
-- Idempotent. The enum value is added here and only used from 0002 onwards.

create extension if not exists pg_trgm with schema extensions;

alter type public.user_role add value if not exists 'nurse';

-- Helper functions reference public.profiles columns that are added in 0002.
set local check_function_bodies = off;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.current_clinic_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select clinic_id from public.profiles where id = auth.uid()
$$;

create or replace function public.current_app_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role::text from public.profiles where id = auth.uid()
$$;

revoke all on function public.current_clinic_id() from public, anon;
revoke all on function public.current_app_role() from public, anon;
grant execute on function public.current_clinic_id() to authenticated, service_role;
grant execute on function public.current_app_role() to authenticated, service_role;
