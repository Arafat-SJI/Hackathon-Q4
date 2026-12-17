-- 0010: Phase 5 support.
--  * public.search_clinic_memory(): global keyword search over ACTIVE memory
--    (full-text search_tsv + ILIKE + pg_trgm word similarity). SECURITY INVOKER,
--    so RLS keeps it inside the caller's clinic. No OpenAI.
--  * public.clinic_status(): live checks for /architecture — clinic-scoped row
--    counts, RLS flags of the app tables, applied migrations and token usage
--    totals. SECURITY DEFINER (reads pg_class / app_migrations) but every count is
--    filtered by public.current_clinic_id(); returns null for callers without a clinic.

create or replace function public.search_clinic_memory(
  p_query text,
  p_category text default null,
  p_patient_id uuid default null,
  p_limit integer default 60
)
returns table (id uuid, score real)
language sql
stable
security invoker
set search_path = public, extensions
as $$
  with input as (
    select lower(btrim(left(coalesce(p_query, ''), 120))) as phrase
  ),
  terms as (
    select distinct t as term
    from input, regexp_split_to_table(input.phrase, '[^[:alnum:]]+') as t
    where t ~ '^[[:alnum:]]{2,40}$'
  ),
  q as (
    select case when count(*) = 0 then null
                else to_tsquery('english', string_agg(term || ':*', ' & ')) end as tsq
    from terms
    where term ~ '^[[:alnum:]]{3,40}$'
  ),
  scored as (
    select
      m.id,
      (
        coalesce(ts_rank(m.search_tsv, q.tsq), 0) * 2
        + case when (coalesce(m.title, '') || ' ' || m.fact_text) ilike '%' || i.phrase || '%' then 1.5 else 0 end
        + (select count(*) from terms
           where (coalesce(m.title, '') || ' ' || m.fact_text) ilike '%' || terms.term || '%') * 0.5
        + coalesce((select max(word_similarity(terms.term, coalesce(m.title, '') || ' ' || m.fact_text)) from terms), 0)
      )::real as score,
      (q.tsq is not null and m.search_tsv @@ q.tsq) as fts_hit,
      ((coalesce(m.title, '') || ' ' || m.fact_text) ilike '%' || i.phrase || '%') as phrase_hit,
      (
        select count(*) = (select count(*) from terms) and count(*) > 0
        from terms
        where (coalesce(m.title, '') || ' ' || m.fact_text) ilike '%' || terms.term || '%'
           or word_similarity(terms.term, coalesce(m.title, '') || ' ' || m.fact_text) >= 0.5
      ) as words_hit
    from public.memory_items m
    cross join q
    cross join input i
    where m.status = 'active'
      and length(i.phrase) >= 2
      and (p_category is null or m.category = p_category)
      and (p_patient_id is null or m.patient_id = p_patient_id)
  )
  select scored.id, scored.score
  from scored
  where scored.fts_hit or scored.phrase_hit or scored.words_hit
  order by scored.score desc
  limit least(greatest(coalesce(p_limit, 60), 1), 200);
$$;

revoke all on function public.search_clinic_memory(text, text, uuid, integer) from public, anon;
grant execute on function public.search_clinic_memory(text, text, uuid, integer) to authenticated, service_role;

create or replace function public.clinic_status()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_clinic uuid := public.current_clinic_id();
  v_tables jsonb;
  v_tokens jsonb;
  v_migrations jsonb;
begin
  if v_clinic is null then
    return null;
  end if;

  select jsonb_agg(jsonb_build_object('name', t.name, 'rows', t.rows, 'rls', coalesce(c.relrowsecurity, false)) order by t.ord)
  into v_tables
  from (
    values
      (1, 'clinics', (select count(*) from public.clinics where id = v_clinic)),
      (2, 'profiles', (select count(*) from public.profiles where clinic_id = v_clinic)),
      (3, 'patients', (select count(*) from public.patients where clinic_id = v_clinic)),
      (4, 'visit_notes', (select count(*) from public.visit_notes where clinic_id = v_clinic)),
      (5, 'memory_items', (select count(*) from public.memory_items where clinic_id = v_clinic)),
      (6, 'memory_revisions', (select count(*) from public.memory_revisions where clinic_id = v_clinic)),
      (7, 'follow_ups', (select count(*) from public.follow_ups where clinic_id = v_clinic)),
      (8, 'chat_sessions', (select count(*) from public.chat_sessions where clinic_id = v_clinic)),
      (9, 'chat_messages', (select count(*) from public.chat_messages where clinic_id = v_clinic)),
      (10, 'audit_logs', (select count(*) from public.audit_logs where clinic_id = v_clinic))
  ) as t(ord, name, rows)
  left join pg_class c on c.relname = t.name and c.relnamespace = 'public'::regnamespace;

  select jsonb_build_object(
    'extraction_calls', (select count(*) from public.visit_notes where clinic_id = v_clinic and prompt_tokens is not null),
    'extraction_prompt_tokens', (select coalesce(sum(prompt_tokens), 0) from public.visit_notes where clinic_id = v_clinic),
    'extraction_completion_tokens', (select coalesce(sum(completion_tokens), 0) from public.visit_notes where clinic_id = v_clinic),
    'chat_calls', (select count(*) from public.chat_messages where clinic_id = v_clinic and role = 'assistant' and prompt_tokens is not null),
    'chat_prompt_tokens', (select coalesce(sum(prompt_tokens), 0) from public.chat_messages where clinic_id = v_clinic),
    'chat_completion_tokens', (select coalesce(sum(completion_tokens), 0) from public.chat_messages where clinic_id = v_clinic),
    'answers', (select count(*) from public.chat_messages where clinic_id = v_clinic and role = 'assistant'),
    'answers_without_model', (select count(*) from public.chat_messages where clinic_id = v_clinic and role = 'assistant' and prompt_tokens is null)
  ) into v_tokens;

  select jsonb_build_object('count', count(*), 'latest', max(name)) into v_migrations from public.app_migrations;

  return jsonb_build_object(
    'tables', v_tables,
    'tokens', v_tokens,
    'migrations', v_migrations,
    'all_rls', (select bool_and(coalesce(c.relrowsecurity, false))
                from pg_class c
                where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'),
    'checked_at', now()
  );
end;
$$;

revoke all on function public.clinic_status() from public, anon;
grant execute on function public.clinic_status() to authenticated, service_role;
