-- 0004: memory_items, memory_revisions, follow_ups.

create table if not exists public.memory_items (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  patient_id uuid not null references public.patients (id) on delete cascade,
  cite_no integer not null,
  category text not null
    check (category in ('allergy', 'medication', 'decision', 'reason', 'follow_up', 'context', 'owner', 'preference', 'other')),
  title text,
  fact_text text not null,
  details jsonb not null default '{}'::jsonb,
  status text not null default 'active'
    check (status in ('pending_review', 'active', 'superseded', 'forgotten', 'rejected')),
  verified boolean not null default false,
  verified_by uuid references public.profiles (id) on delete set null,
  verified_at timestamptz,
  confidence numeric(4, 3) check (confidence is null or (confidence >= 0 and confidence <= 1)),
  source_note_id uuid references public.visit_notes (id) on delete set null,
  source_quote text,
  supersedes_id uuid references public.memory_items (id) on delete set null,
  forgotten_at timestamptz,
  forgotten_by uuid references public.profiles (id) on delete set null,
  forget_reason text,
  search_tsv tsvector generated always as (
    to_tsvector('english'::regconfig, coalesce(title, '') || ' ' || fact_text)
  ) stored,
  is_demo boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint memory_items_patient_cite_key unique (patient_id, cite_no)
);

create index if not exists memory_items_patient_status_category_idx
  on public.memory_items (patient_id, status, category);
create index if not exists memory_items_clinic_status_idx
  on public.memory_items (clinic_id, status);
create index if not exists memory_items_search_tsv_idx
  on public.memory_items using gin (search_tsv);
create index if not exists memory_items_fact_text_trgm_idx
  on public.memory_items using gin (fact_text extensions.gin_trgm_ops);

drop trigger if exists set_memory_items_updated_at on public.memory_items;
create trigger set_memory_items_updated_at
  before update on public.memory_items
  for each row execute function public.set_updated_at();

-- Per-patient citation numbers (M1, M2, ...). Assigned when the insert leaves cite_no null.
create or replace function public.assign_memory_cite_no()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.cite_no is null then
    perform pg_advisory_xact_lock(hashtextextended(new.patient_id::text, 0));
    select coalesce(max(cite_no), 0) + 1
      into new.cite_no
      from public.memory_items
      where patient_id = new.patient_id;
  end if;
  return new;
end;
$$;

-- cite_no is NOT NULL; BEFORE triggers run before that check, so omitting it is allowed.
drop trigger if exists assign_memory_cite_no on public.memory_items;
create trigger assign_memory_cite_no
  before insert on public.memory_items
  for each row execute function public.assign_memory_cite_no();

create table if not exists public.memory_revisions (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  memory_id uuid not null references public.memory_items (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  change_type text not null
    check (change_type in ('created', 'extracted', 'approved', 'edited', 'verified', 'forgotten', 'restored', 'superseded', 'rejected')),
  previous_text text,
  new_text text,
  previous_json jsonb,
  new_json jsonb,
  reason text,
  created_at timestamptz not null default now()
);

create index if not exists memory_revisions_memory_created_idx
  on public.memory_revisions (memory_id, created_at);

create table if not exists public.follow_ups (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  patient_id uuid not null references public.patients (id) on delete cascade,
  memory_id uuid references public.memory_items (id) on delete set null,
  source_note_id uuid references public.visit_notes (id) on delete set null,
  description text not null,
  owner_id uuid references public.profiles (id) on delete set null,
  owner_name text,
  due_date date,
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  status text not null default 'open'
    check (status in ('open', 'in_progress', 'completed', 'cancelled')),
  completed_at timestamptz,
  completed_by uuid references public.profiles (id) on delete set null,
  is_demo boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists follow_ups_clinic_status_due_idx
  on public.follow_ups (clinic_id, status, due_date);
create index if not exists follow_ups_patient_status_idx
  on public.follow_ups (patient_id, status);

drop trigger if exists set_follow_ups_updated_at on public.follow_ups;
create trigger set_follow_ups_updated_at
  before update on public.follow_ups
  for each row execute function public.set_updated_at();
