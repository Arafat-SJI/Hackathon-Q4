// Memory-first retrieval for the copilot. Runs BEFORE every answer.
// Plain module (no server-only imports) that takes a Supabase client, so the same
// code runs in route handlers (cookie client, RLS) and in zero-token tests.
import { MAX_RETRIEVED, SAFETY_CATEGORIES, questionIntent, questionTerms } from "./copilot-core.mjs";

const ITEM_SELECT =
  "id, cite_no, category, title, fact_text, verified, source_note_id, created_at, source_note:visit_notes(title, visit_at)";

function shape(row, reason) {
  return {
    id: row.id,
    cite_no: row.cite_no,
    category: row.category,
    title: row.title,
    fact_text: row.fact_text,
    verified: row.verified,
    source_note_id: row.source_note_id,
    source_title: row.source_note?.title ?? null,
    source_date: row.source_note?.visit_at ? String(row.source_note.visit_at).slice(0, 10) : null,
    reason,
  };
}

function activeItems(supabase, clinicId, patientId) {
  return supabase
    .from("memory_items")
    .select(ITEM_SELECT)
    .eq("clinic_id", clinicId)
    .eq("patient_id", patientId)
    .eq("status", "active");
}

/**
 * Retrieves the patient's ACTIVE memory for a question (forgotten, superseded and
 * rejected items are never returned).
 *   1. safety: every active allergy and medication (always included);
 *   2. keyword: search_tsv / ILIKE / pg_trgm via match_patient_memory();
 *   3. category intent ("why" -> reasons/decisions, "follow-up" -> follow-ups, ...).
 * Embeddings are optional: `embedFallback(question)` (returning item ids) is only
 * consulted when keyword + intent retrieval finds fewer than 2 items.
 * Returns { items (max 12, each { id, cite_no, ..., reason }), relevant, terms }.
 */
export async function retrieveMemory(supabase, { clinicId, patientId, question, limit = MAX_RETRIEVED, embedFallback } = {}) {
  if (!clinicId || !patientId) throw new Error("retrieveMemory needs clinicId and patientId.");
  const terms = questionTerms(question);
  const intent = questionIntent(question);
  const intentCategories = intent.broad ? null : intent.categories.filter((c) => !SAFETY_CATEGORIES.includes(c));

  const [safety, matches, byIntent] = await Promise.all([
    activeItems(supabase, clinicId, patientId).in("category", SAFETY_CATEGORIES).order("cite_no").limit(20),
    terms.length
      ? supabase.rpc("match_patient_memory", { p_patient_id: patientId, p_terms: terms, p_limit: 24 })
      : Promise.resolve({ data: [] }),
    intent.broad
      ? activeItems(supabase, clinicId, patientId).order("created_at", { ascending: false }).limit(24)
      : intentCategories.length
        ? activeItems(supabase, clinicId, patientId).in("category", intentCategories).order("created_at", { ascending: false }).limit(24)
        : Promise.resolve({ data: [] }),
  ]);
  for (const result of [safety, matches, byIntent]) {
    if (result.error) throw new Error(`Memory retrieval failed: ${result.error.message}`);
  }

  const matchIds = (matches.data ?? []).map((r) => r.id);
  let matched = [];
  if (matchIds.length) {
    const { data, error } = await activeItems(supabase, clinicId, patientId).in("id", matchIds);
    if (error) throw new Error(`Memory retrieval failed: ${error.message}`);
    const rank = new Map(matchIds.map((id, i) => [id, i]));
    matched = (data ?? []).sort((a, b) => rank.get(a.id) - rank.get(b.id)).map((r) => shape(r, "keyword"));
  }

  let semantic = [];
  const keywordHits = new Set([...matched.map((m) => m.id), ...(byIntent.data ?? []).map((r) => r.id)]);
  if (keywordHits.size < 2 && typeof embedFallback === "function") {
    const ids = (await embedFallback(question)) ?? [];
    if (ids.length) {
      const { data } = await activeItems(supabase, clinicId, patientId).in("id", ids.slice(0, limit));
      semantic = (data ?? []).map((r) => shape(r, "semantic"));
    }
  }

  const safetyItems = (safety.data ?? []).map((r) => shape(r, "safety"));
  const ordered = [];
  const seen = new Set();
  for (const item of [...matched, ...semantic, ...(byIntent.data ?? []).map((r) => shape(r, "category")), ...safetyItems]) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    ordered.push(item);
  }

  // Cap: drop the lowest-ranked non-safety items first so allergies/medications always stay.
  const safetyIds = new Set(safetyItems.map((s) => s.id));
  while (ordered.length > limit) {
    const idx = ordered.findLastIndex((m) => !safetyIds.has(m.id));
    ordered.splice(idx === -1 ? ordered.length - 1 : idx, 1);
  }

  const asksSafety = intent.categories.some((c) => SAFETY_CATEGORIES.includes(c));
  const relevant =
    matched.length > 0 || semantic.length > 0 || (byIntent.data ?? []).length > 0 || (asksSafety && safetyItems.length > 0);

  return { items: ordered, relevant, terms };
}
