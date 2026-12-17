-- 0005: chat_sessions, chat_messages, audit_logs, app_migrations.

create table if not exists public.chat_sessions (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  patient_id uuid not null references public.patients (id) on delete cascade,
  title text,
  session_label text,
  created_by uuid references public.profiles (id) on delete set null,
  ended_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists chat_sessions_patient_created_idx
  on public.chat_sessions (patient_id, created_at desc);

drop trigger if exists set_chat_sessions_updated_at on public.chat_sessions;
create trigger set_chat_sessions_updated_at
  before update on public.chat_sessions
  for each row execute function public.set_updated_at();

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  session_id uuid not null references public.chat_sessions (id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  answer_parts jsonb,
  citations jsonb not null default '[]'::jsonb,
  retrieved_memory_ids uuid[],
  retrieved_count integer,
  model text,
  prompt_tokens integer,
  completion_tokens integer,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists chat_messages_session_created_idx
  on public.chat_messages (session_id, created_at);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  patient_id uuid references public.patients (id) on delete set null,
  memory_id uuid references public.memory_items (id) on delete set null,
  note_id uuid references public.visit_notes (id) on delete set null,
  entity_type text,
  entity_id uuid,
  action text not null,
  summary text,
  before_json jsonb,
  after_json jsonb,
  metadata jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_logs_clinic_created_idx
  on public.audit_logs (clinic_id, created_at desc);
create index if not exists audit_logs_patient_created_idx
  on public.audit_logs (patient_id, created_at desc);

create table if not exists public.app_migrations (
  name text primary key,
  applied_at timestamptz not null default now()
);
