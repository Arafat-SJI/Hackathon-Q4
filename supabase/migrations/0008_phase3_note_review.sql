-- 0008: Phase 3 support.
--  * patient_summaries.review_count now counts facts waiting in pending_review notes
--    (extracted facts live in visit_notes.extracted_json until a human approves them).
--  * public.approve_note_review(): writes an approved review atomically
--    (memory_items, memory_revisions, follow_ups, audit_logs, note status).
--    SECURITY INVOKER, so every statement runs under the caller's RLS policies.

create or replace view public.patient_summaries
with (security_invoker = true) as
select
  p.*,
  doc.full_name as primary_doctor_name,
  coalesce(m.memory_count, 0)::int as memory_count,
  (coalesce(m.review_count, 0) + coalesce(n.pending_fact_count, 0))::int as review_count,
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
) v on true
left join lateral (
  select sum(
    case when jsonb_typeof(vn.extracted_json -> 'facts') = 'array'
      then jsonb_array_length(vn.extracted_json -> 'facts') else 0 end
  ) as pending_fact_count
  from public.visit_notes vn
  where vn.patient_id = p.id and vn.extraction_status = 'pending_review'
) n on true;

revoke all on public.patient_summaries from anon;
grant select on public.patient_summaries to authenticated, service_role;

-- p_items: fully resolved approved facts, built and validated by the app:
--   [{ category, title, fact_text, original_text, source_quote, confidence, details,
--      edited, supersede_id, follow_up: { description, owner_id, owner_name, due_date } | null }]
-- p_review: the reviewer's decisions, stored on the note for the read-only review view.
create or replace function public.approve_note_review(p_note_id uuid, p_items jsonb, p_review jsonb)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_note public.visit_notes%rowtype;
  v_actor uuid := auth.uid();
  v_item jsonb;
  v_memory_id uuid;
  v_follow_up_id uuid;
  v_old public.memory_items%rowtype;
  v_created jsonb := '[]'::jsonb;
  v_superseded jsonb := '[]'::jsonb;
  v_follow_ups jsonb := '[]'::jsonb;
  v_now timestamptz := now();
begin
  select * into v_note from public.visit_notes where id = p_note_id for update;
  if not found then
    raise exception 'note not found' using errcode = 'P0002';
  end if;
  if v_note.extraction_status <> 'pending_review' then
    raise exception 'note is not waiting for review' using errcode = '55000';
  end if;

  for v_item in select * from jsonb_array_elements(coalesce(p_items, '[]'::jsonb))
  loop
    insert into public.memory_items (
      clinic_id, patient_id, category, title, fact_text, details, status,
      verified, verified_by, verified_at, confidence, source_note_id, source_quote,
      supersedes_id, is_demo, created_by
    ) values (
      v_note.clinic_id, v_note.patient_id, v_item ->> 'category', nullif(v_item ->> 'title', ''),
      v_item ->> 'fact_text', coalesce(v_item -> 'details', '{}'::jsonb), 'active',
      true, v_actor, v_now, nullif(v_item ->> 'confidence', '')::numeric, v_note.id,
      nullif(v_item ->> 'source_quote', ''), nullif(v_item ->> 'supersede_id', '')::uuid,
      v_note.is_demo, v_actor
    ) returning id into v_memory_id;

    insert into public.memory_revisions (clinic_id, memory_id, actor_id, change_type, new_text, new_json, reason)
    values
      (v_note.clinic_id, v_memory_id, v_actor, 'extracted', v_item ->> 'original_text',
       jsonb_build_object('confidence', v_item -> 'confidence', 'source_quote', v_item -> 'source_quote'),
       'Extracted from visit note'),
      (v_note.clinic_id, v_memory_id, v_actor, 'approved', v_item ->> 'fact_text', null,
       case when (v_item ->> 'edited')::boolean then 'Edited and approved during review' else 'Approved during review' end);

    insert into public.audit_logs (clinic_id, actor_id, patient_id, memory_id, note_id, entity_type, entity_id, action, summary, after_json)
    values (v_note.clinic_id, v_actor, v_note.patient_id, v_memory_id, v_note.id, 'memory', v_memory_id,
      'memory.approved', left(format('Approved %s: %s', v_item ->> 'category', v_item ->> 'fact_text'), 300),
      jsonb_build_object('category', v_item ->> 'category', 'fact_text', v_item ->> 'fact_text', 'edited', v_item -> 'edited'));

    v_created := v_created || jsonb_build_object('id', v_memory_id, 'category', v_item ->> 'category');

    if nullif(v_item ->> 'supersede_id', '') is not null then
      select * into v_old from public.memory_items
        where id = (v_item ->> 'supersede_id')::uuid and patient_id = v_note.patient_id and status = 'active'
        for update;
      if found then
        update public.memory_items set status = 'superseded' where id = v_old.id;
        insert into public.memory_revisions (clinic_id, memory_id, actor_id, change_type, previous_text, new_text, reason)
        values (v_note.clinic_id, v_old.id, v_actor, 'superseded', v_old.fact_text, v_item ->> 'fact_text',
          'Replaced by a fact from a reviewed visit note');
        insert into public.audit_logs (clinic_id, actor_id, patient_id, memory_id, note_id, entity_type, entity_id, action, summary, before_json, after_json)
        values (v_note.clinic_id, v_actor, v_note.patient_id, v_old.id, v_note.id, 'memory', v_old.id,
          'memory.superseded', left(format('Superseded: %s', v_old.fact_text), 300),
          jsonb_build_object('status', 'active', 'fact_text', v_old.fact_text),
          jsonb_build_object('status', 'superseded', 'superseded_by', v_memory_id));
        v_superseded := v_superseded || to_jsonb(v_old.id);
      end if;
    end if;

    if jsonb_typeof(v_item -> 'follow_up') = 'object' then
      insert into public.follow_ups (clinic_id, patient_id, memory_id, source_note_id, description, owner_id, owner_name, due_date, is_demo, created_by)
      values (v_note.clinic_id, v_note.patient_id, v_memory_id, v_note.id,
        v_item -> 'follow_up' ->> 'description',
        nullif(v_item -> 'follow_up' ->> 'owner_id', '')::uuid,
        nullif(v_item -> 'follow_up' ->> 'owner_name', ''),
        nullif(v_item -> 'follow_up' ->> 'due_date', '')::date,
        v_note.is_demo, v_actor)
      returning id into v_follow_up_id;
      insert into public.audit_logs (clinic_id, actor_id, patient_id, memory_id, note_id, entity_type, entity_id, action, summary, after_json)
      values (v_note.clinic_id, v_actor, v_note.patient_id, v_memory_id, v_note.id, 'follow_up', v_follow_up_id,
        'follow_up.created', left(format('Follow-up: %s', v_item -> 'follow_up' ->> 'description'), 300), v_item -> 'follow_up');
      v_follow_ups := v_follow_ups || to_jsonb(v_follow_up_id);
    end if;
  end loop;

  update public.visit_notes
    set extraction_status = case when jsonb_array_length(v_created) > 0 then 'approved' else 'rejected' end,
        reviewed_at = v_now,
        reviewed_by = v_actor,
        extracted_json = coalesce(extracted_json, '{}'::jsonb) || jsonb_build_object('review', p_review)
    where id = v_note.id;

  insert into public.audit_logs (clinic_id, actor_id, patient_id, note_id, entity_type, entity_id, action, summary, after_json)
  values (v_note.clinic_id, v_actor, v_note.patient_id, v_note.id, 'note', v_note.id,
    case when jsonb_array_length(v_created) > 0 then 'note.approved' else 'note.rejected' end,
    format('Reviewed note "%s": %s saved, %s superseded, %s follow-ups',
      coalesce(v_note.title, 'Visit note'), jsonb_array_length(v_created), jsonb_array_length(v_superseded), jsonb_array_length(v_follow_ups)),
    jsonb_build_object('created', jsonb_array_length(v_created), 'superseded', jsonb_array_length(v_superseded), 'follow_ups', jsonb_array_length(v_follow_ups)));

  return jsonb_build_object('created', v_created, 'superseded', v_superseded, 'follow_ups', v_follow_ups);
end;
$$;

revoke all on function public.approve_note_review(uuid, jsonb, jsonb) from public, anon;
grant execute on function public.approve_note_review(uuid, jsonb, jsonb) to authenticated;
