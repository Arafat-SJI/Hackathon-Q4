// Pure extraction helpers: schema, prompt, quote verification, highlight segments,
// conflict detection and review planning. No network, no server-only imports,
// so scripts/test-extraction.mjs can test everything here with zero AI calls.
import { z } from "zod";

export const CATEGORIES = ["allergy", "medication", "decision", "reason", "follow_up", "context", "owner", "preference", "other"];
export const MAX_FACTS = 15;
export const MAX_NOTE_CHARS = 6000;
export const MAX_OUTPUT_TOKENS = 900;

/** Validation schema (ARCHITECTURE.md 11.1). Applied to every model result before it is stored. */
export const ExtractedFact = z.object({
  category: z.enum(CATEGORIES),
  title: z.string().max(120),
  fact_text: z.string().max(300),
  source_quote: z.string().max(300),
  confidence: z.number().min(0).max(1),
  owner_name: z.string().nullable(),
  due_in_days: z.number().int().nullable(),
  due_date: z.string().nullable(),
});
export const ExtractionResult = z.object({ facts: z.array(ExtractedFact).max(MAX_FACTS) });

/**
 * Schema sent to the model. Same fields, but length limits live in the descriptions:
 * strict structured-output mode rejects some JSON-schema keywords, and over-long
 * values are clamped in normalizeExtraction() anyway.
 */
export const ModelExtractionResult = z.object({
  facts: z
    .array(
      z.object({
        category: z.enum(CATEGORIES),
        title: z.string().describe("Short label, max 8 words"),
        fact_text: z.string().describe("One self-contained fact, max 40 words"),
        source_quote: z.string().describe("Exact words copied from the note"),
        confidence: z.number().describe("0 to 1"),
        owner_name: z.string().nullable().describe("Person responsible, follow_up only"),
        due_in_days: z.number().int().nullable().describe("Days until due, follow_up only"),
        due_date: z.string().nullable().describe("YYYY-MM-DD if a date is stated"),
      }),
    )
    .describe(`At most ${MAX_FACTS} facts`),
});

export const SYSTEM_PROMPT =
  "You extract structured clinical memory from a visit note. Return only facts explicitly stated in the note. " +
  "Categories: allergy, medication, decision, reason, follow_up, context, owner, preference, other. " +
  "Put the why of a decision in a separate reason fact. source_quote must be copied verbatim from the note. " +
  "Do not infer or invent. Use null when owner or due date is not stated.";

export function truncateNote(text) {
  const clean = String(text ?? "").trim();
  return clean.length > MAX_NOTE_CHARS ? clean.slice(0, MAX_NOTE_CHARS) : clean;
}

export function buildPrompt({ text, noteType }) {
  return `Note type: ${noteType || "consultation"}\nNote:\n${truncateNote(text)}`;
}

// ------------------------------------------------------------ quote location

/** Lowercased, whitespace-collapsed copy of `text` plus a map back to original indexes. */
function normalizeWithMap(text) {
  let out = "";
  const map = [];
  let lastSpace = true;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (/\s/.test(ch)) {
      if (!lastSpace) {
        out += " ";
        map.push(i);
      }
      lastSpace = true;
    } else {
      out += ch.toLowerCase();
      map.push(i);
      lastSpace = false;
    }
  }
  return { out, map };
}

const WORD_RE = /[a-z0-9]+/g;
const words = (s) => String(s ?? "").toLowerCase().match(WORD_RE) ?? [];

/**
 * Finds `quote` in `text`. Exact match first, then case/whitespace-insensitive,
 * then a fuzzy word-window match (>= 80% of the quote's words, in a window of the same length).
 * Returns { start, end, exact } or null.
 */
export function locateQuote(text, quote) {
  const source = String(text ?? "");
  const q = String(quote ?? "").trim().replace(/^["'“”]+|["'“”.]+$/g, "");
  if (!source || q.length < 3) return null;

  const exactAt = source.indexOf(q);
  if (exactAt !== -1) return { start: exactAt, end: exactAt + q.length, exact: true };

  const { out, map } = normalizeWithMap(source);
  const nq = normalizeWithMap(q).out;
  const loose = out.indexOf(nq);
  if (loose !== -1) return { start: map[loose], end: map[loose + nq.length - 1] + 1, exact: false };

  const qWords = words(q);
  if (qWords.length < 2) return null;
  const tokens = [];
  for (const m of source.matchAll(/[A-Za-z0-9]+/g)) tokens.push({ w: m[0].toLowerCase(), start: m.index, end: m.index + m[0].length });
  const need = new Set(qWords);
  let best = null;
  for (let i = 0; i + qWords.length <= tokens.length; i += 1) {
    const window = tokens.slice(i, i + qWords.length);
    const hit = window.filter((t) => need.has(t.w)).length / qWords.length;
    if (hit >= 0.8 && (!best || hit > best.hit)) best = { hit, start: window[0].start, end: window.at(-1).end };
  }
  return best ? { start: best.start, end: best.end, exact: false } : null;
}

// ------------------------------------------------------------- normalization

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const clampText = (value, max) => String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);

function validIsoDate(value) {
  if (typeof value !== "string" || !ISO_DATE_RE.test(value)) return null;
  const d = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value ? null : value;
}

/**
 * Validates and cleans a raw model result against the note text.
 * Returns { facts, dropped } where every fact passes ExtractedFact and carries
 * quote_verified / quote_start / quote_end for highlighting.
 */
export function normalizeExtraction(raw, noteText) {
  const list = Array.isArray(raw?.facts) ? raw.facts : [];
  const seen = new Set();
  const facts = [];
  let dropped = 0;

  for (const item of list) {
    if (facts.length >= MAX_FACTS) {
      dropped += 1;
      continue;
    }
    const category = CATEGORIES.includes(item?.category) ? item.category : "other";
    const fact_text = clampText(item?.fact_text, 300);
    if (fact_text.length < 2) {
      dropped += 1;
      continue;
    }
    const key = `${category}:${fact_text.toLowerCase()}`;
    if (seen.has(key)) {
      dropped += 1;
      continue;
    }
    seen.add(key);

    const quote = clampText(item?.source_quote, 300);
    const located = locateQuote(noteText, quote);
    const confidence = Number(item?.confidence);
    const dueDays = Number(item?.due_in_days);

    const fact = {
      category,
      title: clampText(item?.title, 120) || fact_text.slice(0, 60),
      fact_text,
      source_quote: located ? String(noteText).slice(located.start, located.end).slice(0, 300) : quote,
      confidence: Number.isFinite(confidence) ? Math.min(1, Math.max(0, confidence)) : 0.5,
      owner_name: clampText(item?.owner_name, 120) || null,
      due_in_days: Number.isInteger(dueDays) && dueDays >= 0 && dueDays <= 3650 ? dueDays : null,
      due_date: validIsoDate(item?.due_date),
    };
    const parsed = ExtractedFact.safeParse(fact);
    if (!parsed.success) {
      dropped += 1;
      continue;
    }
    facts.push({
      ...parsed.data,
      quote_verified: Boolean(located),
      quote_start: located?.start ?? null,
      quote_end: located?.end ?? null,
    });
  }
  return { facts: facts.map((f, index) => ({ index, ...f })), dropped };
}

// ---------------------------------------------------------------- highlights

const MARKS = { follow_up: "followup", preference: "context", other: "context" };
export const markFor = (category) => MARKS[category] ?? category;

/** Note text split into strings and { mark, text } highlights (ARCHITECTURE.md 11.3). */
export function buildSegments(text, facts) {
  const source = String(text ?? "");
  const ranges = [];
  for (const fact of facts ?? []) {
    let start = fact.quote_start;
    let end = fact.quote_end;
    const stale = !(Number.isInteger(start) && Number.isInteger(end)) || source.slice(start, end) !== fact.source_quote;
    if (stale) {
      const found = locateQuote(source, fact.source_quote);
      if (!found) continue;
      ({ start, end } = found);
    }
    if (end > start) ranges.push({ start, end, mark: markFor(fact.category) });
  }
  ranges.sort((a, b) => a.start - b.start || b.end - a.end);

  const segments = [];
  let cursor = 0;
  for (const r of ranges) {
    if (r.start < cursor) continue;
    if (r.start > cursor) segments.push(source.slice(cursor, r.start));
    segments.push({ mark: r.mark, text: source.slice(r.start, r.end) });
    cursor = r.end;
  }
  if (cursor < source.length) segments.push(source.slice(cursor));
  return segments.length ? segments : [source];
}

// ------------------------------------------------------------------ conflicts

const STOP = new Set([
  "a", "an", "the", "to", "of", "and", "or", "for", "with", "in", "on", "is", "has", "had", "be",
  "patient", "pt", "allergic", "allergy", "allergies", "currently", "taking", "takes", "take", "on",
  "daily", "mg", "start", "started", "continue", "continued", "stop", "stopped", "reports", "known",
]);
const NEGATIVE_ALLERGY_RE = /\b(no known|nkda|nka|no (drug |medication )?allerg|denies (any )?allerg|no allergies)\b/i;
const norm = (s) => words(s).join(" ");

/** Main subject word (usually the drug name) of a fact. */
export function subjectOf(fact) {
  const fromTitle = words(fact.title).find((w) => !STOP.has(w) && !/^\d+$/.test(w));
  if (fromTitle) return fromTitle;
  return words(fact.fact_text).find((w) => !STOP.has(w) && !/^\d+$/.test(w)) ?? null;
}

/**
 * Compares incoming facts with the patient's active memory.
 * Returns one entry per fact: null or { memory_id, cite_no, existing, incoming, kind }
 * where kind is "contradiction" | "update" | "duplicate".
 */
export function detectConflicts(facts, memory) {
  return (facts ?? []).map((fact) => {
    const sameCategory = (memory ?? []).filter((m) => m.category === fact.category);
    const incoming = fact.fact_text;
    const conflict = (m, kind) => ({ memory_id: m.id, cite_no: m.cite_no ?? null, existing: m.fact_text, incoming, kind });

    const duplicate = sameCategory.find((m) => norm(m.fact_text) === norm(incoming));
    if (duplicate) return conflict(duplicate, "duplicate");

    if (fact.category === "allergy") {
      const incomingNegative = NEGATIVE_ALLERGY_RE.test(incoming);
      const opposite = sameCategory.find((m) => NEGATIVE_ALLERGY_RE.test(m.fact_text) !== incomingNegative);
      if (opposite) return conflict(opposite, "contradiction");
    }

    if (fact.category === "allergy" || fact.category === "medication") {
      const subject = subjectOf(fact);
      const same = subject && sameCategory.find((m) => subjectOf(m) === subject);
      if (same) return conflict(same, "update");
    }
    return null;
  });
}

// ------------------------------------------------------------------ follow-ups

/** Due date from an explicit ISO date, else visit date + due_in_days. */
export function resolveDueDate({ due_date, due_in_days }, visitAt) {
  const explicit = validIsoDate(due_date);
  if (explicit) return explicit;
  if (!Number.isInteger(due_in_days) || !visitAt) return null;
  const base = new Date(visitAt);
  if (Number.isNaN(base.getTime())) return null;
  return new Date(base.getTime() + due_in_days * 86400000).toISOString().slice(0, 10);
}

const TITLE_WORDS = new Set(["dr", "doctor", "nurse", "mr", "mrs", "ms", "miss", "admin", "sister"]);

/** Staff member whose name matches `ownerName` ("Nurse Sadia" -> Sadia Islam), or null. */
export function matchStaff(ownerName, staff) {
  const wanted = words(ownerName).filter((w) => !TITLE_WORDS.has(w));
  if (!wanted.length) return null;
  const matches = (staff ?? []).filter((s) => {
    const have = new Set(words(s.full_name).filter((w) => !TITLE_WORDS.has(w)));
    return wanted.every((w) => have.has(w));
  });
  return matches.length === 1 ? matches[0] : null;
}

// ------------------------------------------------------------------ review plan

const ACTIONS = new Set(["approve", "edit", "reject"]);
const RESOLUTIONS = new Set(["keep_existing", "replace", "keep_both"]);

/**
 * Turns reviewer decisions into rows for approve_note_review().
 * decisions: [{ index, action, fact_text?, category?, resolution? }]; facts without a decision are rejected.
 * Returns { items, review, errors } — errors is keyed by fact index.
 */
export function planReview({ facts, conflicts, decisions, staff, visitAt }) {
  const byIndex = new Map();
  const errors = {};
  for (const d of Array.isArray(decisions) ? decisions : []) {
    if (!Number.isInteger(d?.index) || d.index < 0 || d.index >= facts.length) continue;
    byIndex.set(d.index, d);
  }

  const items = [];
  const review = [];
  facts.forEach((fact, index) => {
    const d = byIndex.get(index) ?? { action: "reject" };
    const action = ACTIONS.has(d.action) ? d.action : null;
    if (!action) {
      errors[index] = "Choose approve, edit or reject.";
      return;
    }
    const conflict = conflicts?.[index] ?? null;
    const resolution = RESOLUTIONS.has(d.resolution) ? d.resolution : null;
    const text = action === "edit" ? clampText(d.fact_text, 300) : fact.fact_text;
    const category = action === "edit" && CATEGORIES.includes(d.category) ? d.category : fact.category;

    if (action !== "reject") {
      if (text.length < 2) errors[index] = "The fact text cannot be empty.";
      else if (conflict && !resolution) errors[index] = "Resolve the conflict with existing memory.";
    }
    review.push({ index, action, resolution: conflict ? resolution : null, fact_text: text, category });
    if (action === "reject" || errors[index] || resolution === "keep_existing") return;

    const owner = category === "follow_up" ? matchStaff(fact.owner_name, staff) : null;
    items.push({
      category,
      title: fact.title,
      fact_text: text,
      original_text: fact.fact_text,
      source_quote: fact.quote_verified ? fact.source_quote : null,
      confidence: fact.confidence,
      details: {
        owner_name: fact.owner_name,
        due_date: fact.due_date,
        due_in_days: fact.due_in_days,
        quote_verified: fact.quote_verified,
      },
      edited: text !== fact.fact_text || category !== fact.category,
      supersede_id: conflict && resolution === "replace" ? conflict.memory_id : null,
      follow_up:
        category === "follow_up"
          ? {
              description: text,
              owner_id: owner?.id ?? null,
              owner_name: owner?.full_name ?? fact.owner_name ?? null,
              due_date: resolveDueDate(fact, visitAt),
            }
          : null,
    });
  });
  return { items, review, errors };
}
