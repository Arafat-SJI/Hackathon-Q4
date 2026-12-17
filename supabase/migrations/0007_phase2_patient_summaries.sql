-- 0007: Phase 2 support.
--  * profiles.phone / profiles.preferences for /settings/profile
--  * public.patient_summaries: patient row + counts (security_invoker, so RLS applies)
--  * public.next_patient_code(): next free P-0001 style code for the caller's clinic

alter table public.profiles
  add column if not exists phone text,
  add column if not exists preferences jsonb not null default '{}'::jsonb;

create or replace view public.patient_summaries
with (security_invoker = true) as
select
  p.*,
  doc.full_name as primary_doctor_name,
  coalesce(m.memory_count, 0)::int as memory_count,
  coalesce(m.review_count, 0)::int as review_count,
  coalesce(m.allergy_count, 0)::int as allergy_count,
  coalesce(m.medication_count, 0)::int as medication_count,
  coalesce(m.decision_count, 0)::int as decision_count,
  coalesce(m.allergy_names, '{}'::text[]) as allergy_names,
  coalesce(m.medication_names, '{}'::text[]) as medication_names,
  coalesce(m.allergies_verified, false) as allergies_verified,
  coalesce(f.open_follow_up_count, 0)::int as follow_up_count,
  coalesce(f.overdue_follow_up_count, 0)::int as overdue_follow_up_count,
  f.next_follow_up_due,
  v.last_visit_at
from public.patients p
left join public.profiles doc on doc.id = p.primary_doctor_id
left join lateral (
  select
    count(*) filter (where mi.status = 'active') as memory_count,
    count(*) filter (where mi.status = 'pending_review') as review_count,
    count(*) filter (where mi.status = 'active' and mi.category = 'allergy') as allergy_count,
    count(*) filter (where mi.status = 'active' and mi.category = 'medication') as medication_count,
    count(*) filter (where mi.status = 'active' and mi.category = 'decision') as decision_count,
    array_agg(coalesce(nullif(mi.title, ''), mi.fact_text) order by mi.cite_no)
      filter (where mi.status = 'active' and mi.category = 'allergy') as allergy_names,
    array_agg(coalesce(nullif(mi.title, ''), mi.fact_text) order by mi.cite_no)
      filter (where mi.status = 'active' and mi.category = 'medication') as medication_names,
    bool_and(mi.verified) filter (where mi.status = 'active' and mi.category = 'allergy') as allergies_verified
  from public.memory_items mi
  where mi.patient_id = p.id
) m on true
left join lateral (
  select
    count(*) filter (where fu.status in ('open', 'in_progress')) as open_follow_up_count,
    count(*) filter (where fu.status in ('open', 'in_progress') and fu.due_date < current_date) as overdue_follow_up_count,
    min(fu.due_date) filter (where fu.status in ('open', 'in_progress')) as next_follow_up_due
  from public.follow_ups fu
  where fu.patient_id = p.id
) f on true
left join lateral (
  select max(vn.visit_at) as last_visit_at
  from public.visit_notes vn
  where vn.patient_id = p.id
) v on true;

revoke all on public.patient_summaries from anon;
grant select on public.patient_summaries to authenticated, service_role;

-- Next patient code for the caller's clinic: P-0001, P-0002, ... (RLS limits the rows seen).
create or replace function public.next_patient_code()
returns text
language sql
stable
set search_path = public
as $$
  select 'P-' || lpad(
    (coalesce(max(substring(patient_code from 3)::int), 0) + 1)::text,
    4,
    '0'
  )
  from public.patients
  where clinic_id = public.current_clinic_id()
    and patient_code ~ '^P-[0-9]{1,9}$'
$$;

revoke all on function public.next_patient_code() from public, anon;
grant execute on function public.next_patient_code() to authenticated, service_role;
