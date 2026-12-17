-- 0009: Phase 4 support.
--  * public.match_patient_memory(): ranked keyword retrieval over a patient's ACTIVE
--    memory (full-text search_tsv + ILIKE + pg_trgm word similarity for typos).
--    SECURITY INVOKER, so RLS keeps it clinic-scoped. Forgotten/superseded items
--    can never match.
--  * GIN index on chat_messages.citations for "used in copilot answers" lookups.

create or replace function public.match_patient_memory(p_patient_id uuid, p_terms text[], p_limit integer default 12)
returns table (id uuid, score real)
language sql
stable
security invoker
set search_path = public, extensions
as $$
  with terms as (
    select distinct lower(t) as term
    from unnest(coalesce(p_terms, '{}'::text[])) as t
    where t ~ '^[[:alnum:]]{3,40}$'
  ),
  q as (
    select case when count(*) = 0 then null
                else to_tsquery('english', string_agg(term, ' | ')) end as tsq
    from terms
  ),
  scored as (
    select
      m.id,
      (
        coalesce(ts_rank(m.search_tsv, q.tsq), 0) * 2
        + (select count(*) from terms
           where (coalesce(m.title, '') || ' ' || m.fact_text) ilike '%' || terms.term || '%') * 0.5
        + coalesce((select max(word_similarity(terms.term, coalesce(m.title, '') || ' ' || m.fact_text)) from terms), 0)
      )::real as score,
      (q.tsq is not null and m.search_tsv @@ q.tsq) as fts_hit,
      exists (
        select 1 from terms
        where (coalesce(m.title, '') || ' ' || m.fact_text) ilike '%' || terms.term || '%'
           or word_similarity(terms.term, coalesce(m.title, '') || ' ' || m.fact_text) >= 0.6
      ) as word_hit
    from public.memory_items m
    cross join q
    where m.patient_id = p_patient_id
      and m.status = 'active'
  )
  select scored.id, scored.score
  from scored
  where scored.fts_hit or scored.word_hit
  order by scored.score desc
  limit least(greatest(coalesce(p_limit, 12), 1), 50);
$$;

revoke all on function public.match_patient_memory(uuid, text[], integer) from public, anon;
grant execute on function public.match_patient_memory(uuid, text[], integer) to authenticated, service_role;

create index if not exists chat_messages_citations_idx
  on public.chat_messages using gin (citations jsonb_path_ops);
