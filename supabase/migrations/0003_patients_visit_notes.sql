-- 0003: patients and visit_notes.

create table if not exists public.patients (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  patient_code text not null,
  full_name text not null,
  dob date,
  sex text check (sex in ('F', 'M', 'Other')),
  phone text,
  email text,
  address text,
  emergency_contact_name text,
  emergency_contact_relation text,
  emergency_contact_phone text,
  primary_doctor_id uuid references public.profiles (id) on delete set null,
  avatar_url text,
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint patients_clinic_code_key unique (clinic_id, patient_code)
);

create index if not exists patients_clinic_name_idx on public.patients (clinic_id, full_name);
create index if not exists patients_full_name_trgm_idx
  on public.patients using gin (full_name extensions.gin_trgm_ops);

drop trigger if exists set_patients_updated_at on public.patients;
create trigger set_patients_updated_at
  before update on public.patients
  for each row execute function public.set_updated_at();

create table if not exists public.visit_notes (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  patient_id uuid not null references public.patients (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  title text,
  note_type text not null default 'consultation'
    check (note_type in ('consultation', 'follow_up', 'handoff', 'phone', 'other')),
  visit_at timestamptz not null default now(),
  raw_text text not null,
  extraction_status text not null default 'draft'
    check (extraction_status in ('draft', 'extracting', 'pending_review', 'approved', 'rejected', 'failed')),
  extracted_json jsonb,
  extraction_model text,
  prompt_tokens integer,
  completion_tokens integer,
  extracted_at timestamptz,
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles (id) on delete set null,
  session_label text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists visit_notes_patient_visit_idx
  on public.visit_notes (patient_id, visit_at desc);
create index if not exists visit_notes_clinic_status_idx
  on public.visit_notes (clinic_id, extraction_status);

drop trigger if exists set_visit_notes_updated_at on public.visit_notes;
create trigger set_visit_notes_updated_at
  before update on public.visit_notes
  for each row execute function public.set_updated_at();
