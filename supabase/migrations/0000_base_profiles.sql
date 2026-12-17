-- 0000: base user_role enum + profiles table that 0001/0002 extend.
-- On the original project these came from the Supabase starter template, so this
-- file is a no-op there. It lets a completely empty database be rebuilt from migrations.

do $$
begin
  if not exists (
    select 1 from pg_type t join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public' and t.typname = 'user_role'
  ) then
    create type public.user_role as enum ('admin', 'doctor', 'receptionist', 'lab', 'pharmacy', 'patient');
  end if;
end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  role public.user_role default 'patient',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
