-- 0002: clinics, extended profiles, handle_new_user().

create table if not exists public.clinics (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique,
  address text,
  phone text,
  email text,
  timezone text not null default 'Asia/Dhaka',
  settings jsonb not null default '{}'::jsonb,
  is_demo boolean not null default false,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_clinics_updated_at on public.clinics;
create trigger set_clinics_updated_at
  before update on public.clinics
  for each row execute function public.set_updated_at();

-- Extend the existing (empty) profiles table.
alter table public.profiles
  add column if not exists clinic_id uuid references public.clinics (id) on delete set null,
  add column if not exists title text,
  add column if not exists avatar_url text,
  add column if not exists is_active boolean not null default true,
  add column if not exists onboarded_at timestamptz;

alter table public.profiles alter column role set default 'doctor';

create index if not exists profiles_clinic_id_idx on public.profiles (clinic_id);

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- New auth users get a profile. Role comes from signup metadata; clinic_id stays
-- null until onboarding.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role public.user_role;
  v_full_name text;
begin
  v_role := (
    case lower(trim(coalesce(new.raw_user_meta_data ->> 'role', '')))
      when 'doctor' then 'doctor'
      when 'nurse' then 'nurse'
      when 'clinic admin' then 'admin'
      when 'admin' then 'admin'
      else 'doctor'
    end
  )::public.user_role;

  v_full_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(new.email, ''), '@', 1)
  );

  insert into public.profiles (id, email, full_name, role)
  values (new.id, new.email, v_full_name, v_role)
  on conflict (id) do update
    set email = excluded.email;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
