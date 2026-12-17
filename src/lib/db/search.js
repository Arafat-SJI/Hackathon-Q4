import "server-only";
import { avatarToneFor, CATEGORY_LABELS, CATEGORY_TONES, DEFAULT_TZ, formatShortDate, initialsOf, isoDateInZone } from "@/lib/db/format";
import { UUID_RE } from "@/lib/db/validation";

export const SEARCH_MAX = 120;
const tz = (ctx) => ctx.clinic?.timezone || DEFAULT_TZ;

/** Lowercase search terms (2+ alphanumeric chars), longest first so highlights prefer full words. */
export function searchTerms(q) {
  return [...new Set(String(q ?? "").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((t) => t.length >= 2))]
    .sort((a, b) => b.length - a.length)
    .slice(0, 8);
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Splits `text` into strings and { hit } parts for every term occurrence (case-insensitive). */
export function highlight(text, terms) {
  const value = String(text ?? "");
  if (!terms.length) return [value];
  const re = new RegExp(`(${terms.map(escapeRe).join("|")})`, "giu");
  const parts = value.split(re).filter((s) => s !== "").map((s) => (terms.includes(s.toLowerCase()) ? { hit: s } : s));
  if (parts.some((p) => typeof p !== "string")) return parts;

  // Trigram (typo) matches: mark whole words sharing a 5+ letter prefix with a term.
  const prefixes = terms.filter((t) => t.length >= 6).map((t) => t.slice(0, 5));
  if (!prefixes.length) return parts;
  return value
    .split(/([\p{L}\p{N}]+)/u)
    .filter((s) => s !== "")
    .map((s) => (prefixes.some((p) => s.toLowerCase().startsWith(p)) ? { hit: s } : s));
}

/** ~160-char window of a long note around the first term hit, highlighted. */
function snippet(text, terms) {
  const value = String(text ?? "").replace(/\s+/g, " ");
  const lower = value.toLowerCase();
  const at = terms.map((t) => lower.indexOf(t)).filter((i) => i >= 0).sort((a, b) => a - b)[0] ?? 0;
  const start = Math.max(0, at - 60);
  const end = Math.min(value.length, start + 160);
  return highlight(`${start > 0 ? "…" : ""}${value.slice(start, end)}${end < value.length ? "…" : ""}`, terms);
}

const ilikeTerm = (s) => s.replace(/[\\%_,()*"']/g, " ").trim();

/**
 * Global search (Stitch screen 23), keyword + trigram only (no AI).
 * Returns { q, count, summary, groups: [{ patient, href, items }] } grouped by patient.
 */
export async function searchClinic(ctx, { q = "", category = "", patientId = "" } = {}) {
  const query = String(q ?? "").replace(/\s+/g, " ").trim().slice(0, SEARCH_MAX);
  const terms = searchTerms(query);
  if (!terms.length) return { q: query, count: 0, summary: "", groups: [] };
  const zone = tz(ctx);
  const cat = CATEGORY_LABELS[category] ? category : null;
  const pid = UUID_RE.test(String(patientId ?? "")) ? patientId : null;
  const like = ilikeTerm(query);

  const notesRequest = () => {
    let r = ctx.supabase
      .from("visit_notes")
      .select("id, patient_id, title, visit_at, raw_text, extraction_status")
      .or(`title.ilike.%${like}%,raw_text.ilike.%${like}%`)
      .order("visit_at", { ascending: false })
      .limit(20);
    if (pid) r = r.eq("patient_id", pid);
    return r;
  };
  const patientsRequest = () => {
    let r = ctx.supabase
      .from("patients")
      .select("id, full_name, patient_code, avatar_url")
      .or(`full_name.ilike.%${like}%,patient_code.ilike.%${like}%`)
      .is("archived_at", null)
      .limit(10);
    if (pid) r = r.eq("id", pid);
    return r;
  };

  const [rpc, notes, patients] = await Promise.all([
    ctx.supabase.rpc("search_clinic_memory", { p_query: query, p_category: cat, p_patient_id: pid, p_limit: 60 }),
    cat || !like ? Promise.resolve({ data: [] }) : notesRequest(),
    cat || !like ? Promise.resolve({ data: [] }) : patientsRequest(),
  ]);
  if (rpc.error) throw new Error(`Search failed: ${rpc.error.message}`);

  const ids = (rpc.data ?? []).map((r) => r.id);
  const rank = new Map(ids.map((id, i) => [id, i]));
  let memory = [];
  if (ids.length) {
    const { data, error } = await ctx.supabase
      .from("memory_items")
      .select(
        "id, patient_id, cite_no, category, title, fact_text, verified, source_note_id, created_at, " +
          "patient:patients(id, full_name, patient_code, avatar_url), source_note:visit_notes(title, visit_at)",
      )
      .in("id", ids)
      .eq("status", "active");
    if (error) throw new Error(`Search failed: ${error.message}`);
    memory = (data ?? []).sort((a, b) => rank.get(a.id) - rank.get(b.id));
  }

  // Patients referenced by note hits but not yet loaded.
  const known = new Map();
  for (const m of memory) if (m.patient) known.set(m.patient_id, m.patient);
  for (const p of patients.data ?? []) known.set(p.id, p);
  const missing = [...new Set((notes.data ?? []).map((n) => n.patient_id))].filter((id) => !known.has(id));
  if (missing.length) {
    const { data } = await ctx.supabase.from("patients").select("id, full_name, patient_code, avatar_url").in("id", missing);
    for (const p of data ?? []) known.set(p.id, p);
  }

  const groups = new Map();
  const groupFor = (patientId) => {
    if (!groups.has(patientId)) {
      const p = known.get(patientId) ?? { id: patientId, full_name: "Patient", patient_code: "" };
      groups.set(patientId, {
        patientId,
        patient: {
          id: p.id,
          name: p.full_name,
          code: p.patient_code,
          avatar: p.avatar_url ?? null,
          initials: initialsOf(p.full_name),
          avatarTone: p.avatar_url ? null : avatarToneFor(p.patient_code),
        },
        nameMatch: false,
        items: [],
      });
    }
    return groups.get(patientId);
  };

  for (const m of memory) {
    const note = m.source_note;
    groupFor(m.patient_id).items.push({
      key: m.id,
      kind: "memory",
      category: CATEGORY_LABELS[m.category] ?? "Other",
      tone: CATEGORY_TONES[m.category] ?? "neutral",
      verified: m.verified,
      cite: `M${m.cite_no}`,
      parts: highlight(m.fact_text, terms),
      source: note
        ? `Source: ${note.title || "Visit note"} (${formatShortDate(isoDateInZone(new Date(note.visit_at), zone))})`
        : "Source: entered manually",
      href: `/patients/${m.patient_id}/memory/${m.id}`,
      noteHref: m.source_note_id ? `/patients/${m.patient_id}/notes/${m.source_note_id}` : null,
    });
  }
  for (const n of notes.data ?? []) {
    groupFor(n.patient_id).items.push({
      key: n.id,
      kind: "note",
      category: "Visit note",
      tone: "info",
      verified: false,
      parts: snippet(`${n.title ? `${n.title}: ` : ""}${n.raw_text}`, terms),
      source: `Note · ${formatShortDate(isoDateInZone(new Date(n.visit_at), zone), true)}`,
      href: `/patients/${n.patient_id}/notes/${n.id}`,
      noteHref: null,
    });
  }
  for (const p of patients.data ?? []) groupFor(p.id).nameMatch = true;

  const list = [...groups.values()];
  const memoryCount = memory.length;
  const noteCount = (notes.data ?? []).length;
  const bits = [`${memoryCount} matching memory ${memoryCount === 1 ? "item" : "items"}`];
  if (noteCount) bits.push(`${noteCount} ${noteCount === 1 ? "note" : "notes"}`);
  return {
    q: query,
    terms,
    count: memoryCount + noteCount + list.filter((g) => g.nameMatch && !g.items.length).length,
    summary: `${bits.join(" and ")} across ${list.length} ${list.length === 1 ? "patient" : "patients"}`,
    groups: list,
  };
}

/** Suggestions shown before a search: the clinic's most common active allergy/medication titles. */
export async function searchSuggestions(ctx) {
  const { data } = await ctx.supabase
    .from("memory_items")
    .select("title")
    .eq("status", "active")
    .in("category", ["allergy", "medication", "decision"])
    .not("title", "is", null)
    .limit(300);
  const counts = new Map();
  for (const r of data ?? []) counts.set(r.title, (counts.get(r.title) ?? 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([title]) => title);
}
