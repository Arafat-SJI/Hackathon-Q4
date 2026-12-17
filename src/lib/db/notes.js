import "server-only";
import {
  buildSegments,
  detectConflicts,
  matchStaff,
  normalizeExtraction,
  planReview,
  resolveDueDate,
} from "@/lib/ai/extraction-core.mjs";
import { extractFacts, noteTextHash } from "@/lib/ai/extract";
import { AiNotConfiguredError, aiConfigured } from "@/lib/ai/openai";
import { logAudit } from "@/lib/audit";
import {
  CATEGORY_LABELS,
  CATEGORY_TONES,
  DEFAULT_TZ,
  formatDateTime,
  formatShortDate,
  roleLabelOf,
  zonedLocalToIso,
} from "@/lib/db/format";
import { UUID_RE } from "@/lib/db/validation";

const NOTE_SELECT =
  "id, clinic_id, patient_id, author_id, title, note_type, visit_at, raw_text, extraction_status, extracted_json, " +
  "extraction_model, prompt_tokens, completion_tokens, extracted_at, reviewed_at, created_at, updated_at, " +
  "author:profiles!visit_notes_author_id_fkey(full_name, role)";

export const NOTE_TYPE_LABELS = {
  consultation: "Consultation",
  follow_up: "Follow-up",
  handoff: "Handoff",
  phone: "Phone / Chat",
  other: "Other",
};
const NOTE_TYPE_TONES = { consultation: "info", follow_up: "info", handoff: "owner", phone: "context", other: "neutral" };
const EDITABLE_STATUSES = ["draft", "failed", "pending_review", "rejected"];
const EXTRACTING_TIMEOUT_MS = 2 * 60 * 1000;

const tz = (ctx) => ctx.clinic?.timezone || DEFAULT_TZ;
const factsOf = (note) => (Array.isArray(note?.extracted_json?.facts) ? note.extracted_json.facts : []);
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

function statusView(note, savedCount) {
  const pending = factsOf(note).length;
  switch (note.extraction_status) {
    case "pending_review":
      return { status: `Pending review · ${plural(pending, "fact")}`, detailStatus: "Pending review", statusTone: "warning" };
    case "approved":
      return { status: `Extracted · ${plural(savedCount, "fact")}`, detailStatus: "Extracted", statusTone: "success" };
    case "rejected":
      return { status: "Reviewed · nothing saved", detailStatus: "Reviewed", statusTone: "neutral" };
    case "extracting":
      return { status: "Extracting…", detailStatus: "Extracting", statusTone: "info" };
    case "failed":
      return { status: "Extraction failed", detailStatus: "Extraction failed", statusTone: "danger" };
    default:
      return { status: "Draft", detailStatus: "Draft", statusTone: "neutral" };
  }
}

function headerMeta(note, zone) {
  const day = formatDateTime(note.visit_at, zone).split(" · ")[0];
  return [day, note.author?.full_name ?? "Unknown author", NOTE_TYPE_LABELS[note.note_type] ?? "Note"].join(" · ");
}

function noteBase(note, zone, savedCount = 0) {
  return {
    id: note.id,
    patientId: note.patient_id,
    title: note.title || `${NOTE_TYPE_LABELS[note.note_type] ?? "Visit"} note`,
    type: NOTE_TYPE_LABELS[note.note_type] ?? "Note",
    typeTone: NOTE_TYPE_TONES[note.note_type] ?? "neutral",
    noteType: note.note_type,
    when: formatDateTime(note.visit_at, zone),
    byline: note.author ? `${note.author.full_name ?? "Unknown"} (${roleLabelOf(note.author.role)})` : "Unknown author",
    headerMeta: headerMeta(note, zone),
    extractionStatus: note.extraction_status,
    canEdit: EDITABLE_STATUSES.includes(note.extraction_status),
    canExtract: ["draft", "failed", "rejected"].includes(note.extraction_status),
    canReview: note.extraction_status === "pending_review",
    ...statusView(note, savedCount),
  };
}

/** Raw note row (RLS-scoped). Returns null when missing, in another clinic, or for another patient. */
export async function loadNote(ctx, noteId, patientId) {
  if (!UUID_RE.test(String(noteId ?? ""))) return null;
  let request = ctx.supabase.from("visit_notes").select(NOTE_SELECT).eq("id", noteId);
  if (patientId) request = request.eq("patient_id", patientId);
  const { data, error } = await request.maybeSingle();
  if (error) throw new Error(`Could not load the note: ${error.message}`);
  return data;
}

async function savedMemoryByNote(ctx, noteIds) {
  if (!noteIds.length) return new Map();
  const { data } = await ctx.supabase
    .from("memory_items")
    .select("id, source_note_id, category, title, fact_text, source_quote, status, verified, cite_no")
    .in("source_note_id", noteIds)
    .in("status", ["active", "superseded", "forgotten"])
    .order("cite_no");
  const map = new Map();
  for (const item of data ?? []) {
    if (!map.has(item.source_note_id)) map.set(item.source_note_id, []);
    map.get(item.source_note_id).push(item);
  }
  return map;
}

function countBadges(items) {
  const counts = {};
  for (const item of items) if (item.status === "active") counts[item.category] = (counts[item.category] ?? 0) + 1;
  return Object.entries(counts).map(([category, n]) => ({
    label: `${n} ${CATEGORY_LABELS[category] ?? "Other"}${n === 1 ? "" : "s"}`,
    tone: CATEGORY_TONES[category] ?? "neutral",
  }));
}

/** Notes list for a patient in the NotesList view-model shape. */
export async function listNotes(ctx, patientId) {
  const { data, error } = await ctx.supabase
    .from("visit_notes")
    .select(NOTE_SELECT)
    .eq("patient_id", patientId)
    .order("visit_at", { ascending: false })
    .limit(100);
  if (error) throw new Error(`Could not load notes: ${error.message}`);

  const zone = tz(ctx);
  const saved = await savedMemoryByNote(ctx, (data ?? []).map((n) => n.id));
  return (data ?? []).map((note) => {
    const items = saved.get(note.id) ?? [];
    const text = String(note.raw_text ?? "").replace(/\s+/g, " ").trim();
    return {
      ...noteBase(note, zone, items.filter((i) => i.status === "active").length),
      preview: text.length > 180 ? `${text.slice(0, 180)}...` : text,
      counts: countBadges(items),
    };
  });
}

/** Note detail (Stitch screen 14): highlighted text and the facts extracted from it. */
export async function getNoteDetail(ctx, note) {
  const zone = tz(ctx);
  const saved = (await savedMemoryByNote(ctx, [note.id])).get(note.id) ?? [];
  const facts = factsOf(note);

  let extracted = [];
  let highlightFrom = [];
  if (note.extraction_status === "approved" || note.extraction_status === "rejected") {
    extracted = saved.map((item) => ({
      key: item.id,
      memoryId: item.id,
      category: CATEGORY_LABELS[item.category] ?? "Other",
      tone: CATEGORY_TONES[item.category] ?? "neutral",
      state: item.status === "active" ? "Verified" : item.status === "superseded" ? "Superseded" : "Forgotten",
      stateTone: item.status === "active" ? "text-success" : "text-light-on-surface-subtle",
      text: item.fact_text,
    }));
    highlightFrom = saved.filter((i) => i.source_quote).map((i) => ({ category: i.category, source_quote: i.source_quote }));
  } else if (note.extraction_status === "pending_review") {
    extracted = facts.map((f) => ({
      key: `fact-${f.index}`,
      category: CATEGORY_LABELS[f.category] ?? "Other",
      tone: CATEGORY_TONES[f.category] ?? "neutral",
      state: "Needs review",
      stateTone: "text-warning",
      text: f.fact_text,
    }));
    highlightFrom = facts.filter((f) => f.quote_verified);
  }

  return {
    ...noteBase(note, zone, saved.filter((i) => i.status === "active").length),
    rawText: note.raw_text,
    visitAt: note.visit_at,
    segments: buildSegments(note.raw_text, highlightFrom),
    extracted,
    extractedCount: extracted.length,
    extractionError: note.extraction_status === "failed" ? note.extracted_json?.error ?? null : null,
    usage: note.extraction_model
      ? { model: note.extraction_model, promptTokens: note.prompt_tokens, completionTokens: note.completion_tokens }
      : null,
  };
}

/** Light lookup for the top bar (note titles / meta on note routes). */
export async function listNoteChrome(ctx) {
  const { data } = await ctx.supabase
    .from("visit_notes")
    .select("id, patient_id, title, note_type, visit_at, extraction_status, author:profiles!visit_notes_author_id_fkey(full_name)")
    .order("visit_at", { ascending: false })
    .limit(300);
  const zone = tz(ctx);
  const map = {};
  for (const note of data ?? []) {
    map[note.id] = {
      id: note.id,
      patientId: note.patient_id,
      title: note.title || `${NOTE_TYPE_LABELS[note.note_type] ?? "Visit"} note`,
      headerMeta: headerMeta(note, zone),
      status: note.extraction_status,
    };
  }
  return map;
}

function resolveVisitAt(ctx, value) {
  if (value.visit_local) return zonedLocalToIso(value.visit_local, tz(ctx));
  return value.visit_at ?? null;
}

/** Creates a draft note. Returns { note } | { error }. */
export async function createNote(ctx, patient, value) {
  const visitAt = resolveVisitAt(ctx, value) ?? new Date().toISOString();
  const { data, error } = await ctx.supabase
    .from("visit_notes")
    .insert({
      clinic_id: ctx.clinic.id,
      patient_id: patient.id,
      author_id: ctx.user.id,
      title: value.title ?? null,
      note_type: value.note_type ?? "consultation",
      visit_at: visitAt,
      raw_text: value.raw_text,
      extraction_status: "draft",
      is_demo: Boolean(patient.isDemo),
    })
    .select(NOTE_SELECT)
    .single();
  if (error) return { error: { code: "create_failed", message: "Could not save the note. Please try again." } };

  await logAudit(
    {
      clinicId: ctx.clinic.id,
      actorId: ctx.user.id,
      patientId: patient.id,
      noteId: data.id,
      entityType: "note",
      entityId: data.id,
      action: "note.created",
      summary: `Added ${NOTE_TYPE_LABELS[data.note_type] ?? "visit"} note "${data.title ?? "Visit note"}" for ${patient.name}`,
      after: { title: data.title, note_type: data.note_type, visit_at: data.visit_at, chars: data.raw_text.length },
    },
    ctx.supabase,
  );
  return { note: data };
}

/** Edits a note that has not been approved. Changing the text resets it to draft. */
export async function updateNote(ctx, note, value) {
  if (!EDITABLE_STATUSES.includes(note.extraction_status)) {
    return { error: { code: "not_editable", message: "Approved notes can no longer be edited." }, status: 409 };
  }
  const update = {};
  if ("title" in value) update.title = value.title;
  if ("note_type" in value) update.note_type = value.note_type;
  if ("visit_local" in value || "visit_at" in value) {
    const visitAt = resolveVisitAt(ctx, value);
    if (visitAt) update.visit_at = visitAt;
  }
  const textChanged = "raw_text" in value && value.raw_text !== note.raw_text;
  if (textChanged) {
    Object.assign(update, {
      raw_text: value.raw_text,
      extraction_status: "draft",
      extracted_json: null,
      extraction_model: null,
      prompt_tokens: null,
      completion_tokens: null,
      extracted_at: null,
    });
  }
  const changed = Object.keys(update).filter((k) => ["title", "note_type", "visit_at", "raw_text"].includes(k) && update[k] !== note[k]);
  if (!changed.length) return { note };

  const { data, error } = await ctx.supabase.from("visit_notes").update(update).eq("id", note.id).select(NOTE_SELECT).single();
  if (error) return { error: { code: "update_failed", message: "Could not save the note. Please try again." } };

  await logAudit(
    {
      clinicId: ctx.clinic.id,
      actorId: ctx.user.id,
      patientId: note.patient_id,
      noteId: note.id,
      entityType: "note",
      entityId: note.id,
      action: "note.updated",
      summary: `Edited note "${data.title ?? "Visit note"}" (${changed.join(", ")})${textChanged ? "; extraction reset" : ""}`,
      before: Object.fromEntries(changed.map((k) => [k, k === "raw_text" ? `${note.raw_text.length} chars` : note[k]])),
      after: Object.fromEntries(changed.map((k) => [k, k === "raw_text" ? `${data.raw_text.length} chars` : data[k]])),
    },
    ctx.supabase,
  );
  return { note: data };
}

async function activeMemory(ctx, patientId) {
  const { data } = await ctx.supabase
    .from("memory_items")
    .select("id, cite_no, category, title, fact_text")
    .eq("patient_id", patientId)
    .eq("status", "active")
    .order("cite_no")
    .limit(500);
  return data ?? [];
}

/**
 * Explicit, user-triggered extraction. Reuses the stored result when the note text
 * is unchanged (no AI call). `extractor` is injectable so tests never call OpenAI.
 * Returns { note, reused } | { error, status }.
 */
export async function runNoteExtraction(ctx, note, { extractor = extractFacts } = {}) {
  const hash = noteTextHash(note.raw_text);
  const stored = note.extracted_json;
  const unchanged = stored?.text_hash === hash && Array.isArray(stored?.facts);

  if (unchanged && ["pending_review", "approved"].includes(note.extraction_status)) return { note, reused: true };
  if (unchanged && note.extraction_status === "rejected") {
    const { review: _review, ...rest } = stored;
    const { data, error } = await ctx.supabase
      .from("visit_notes")
      .update({ extraction_status: "pending_review", extracted_json: rest, reviewed_at: null, reviewed_by: null })
      .eq("id", note.id)
      .select(NOTE_SELECT)
      .single();
    if (error) return { error: { code: "update_failed", message: "Could not reopen the review." }, status: 500 };
    return { note: data, reused: true };
  }
  if (note.extraction_status === "extracting" && Date.now() - new Date(note.updated_at).getTime() < EXTRACTING_TIMEOUT_MS) {
    return { error: { code: "busy", message: "Extraction is already running for this note." }, status: 409 };
  }
  if (extractor === extractFacts && !aiConfigured()) {
    return { error: { code: "ai_not_configured", message: new AiNotConfiguredError().message }, status: 503 };
  }

  const { data: locked } = await ctx.supabase
    .from("visit_notes")
    .update({ extraction_status: "extracting" })
    .eq("id", note.id)
    .eq("updated_at", note.updated_at)
    .select("id");
  if (!locked?.length) return { error: { code: "busy", message: "The note changed or is being extracted. Reload and try again." }, status: 409 };

  let result;
  try {
    result = await extractor({ text: note.raw_text, noteType: note.note_type });
  } catch (error) {
    const message = error instanceof AiNotConfiguredError ? error.message : "The AI service could not extract this note. Please try again later.";
    console.error(`[notes] extraction failed: ${error?.name ?? "Error"}`);
    await ctx.supabase
      .from("visit_notes")
      .update({ extraction_status: "failed", extracted_json: { text_hash: hash, error: message } })
      .eq("id", note.id);
    await logAudit(
      {
        clinicId: ctx.clinic.id,
        actorId: ctx.user.id,
        patientId: note.patient_id,
        noteId: note.id,
        entityType: "note",
        entityId: note.id,
        action: "note.extraction_failed",
        summary: `Extraction failed for "${note.title ?? "Visit note"}"`,
      },
      ctx.supabase,
    );
    return { error: { code: "extraction_failed", message }, status: 502 };
  }

  const { facts, dropped } = normalizeExtraction(result.raw, note.raw_text);
  const conflicts = detectConflicts(facts, await activeMemory(ctx, note.patient_id));
  const now = new Date().toISOString();
  const extracted = {
    version: 1,
    text_hash: hash,
    model: result.model,
    facts,
    conflicts,
    dropped,
    extracted_at: now,
  };

  const { data, error } = await ctx.supabase
    .from("visit_notes")
    .update({
      extraction_status: "pending_review",
      extracted_json: extracted,
      extraction_model: result.model,
      prompt_tokens: result.usage?.prompt_tokens ?? null,
      completion_tokens: result.usage?.completion_tokens ?? null,
      extracted_at: now,
      reviewed_at: null,
      reviewed_by: null,
    })
    .eq("id", note.id)
    .select(NOTE_SELECT)
    .single();
  if (error) return { error: { code: "update_failed", message: "Could not store the extraction." }, status: 500 };

  await logAudit(
    {
      clinicId: ctx.clinic.id,
      actorId: ctx.user.id,
      patientId: note.patient_id,
      noteId: note.id,
      entityType: "note",
      entityId: note.id,
      action: "note.extracted",
      summary: `Extracted ${plural(facts.length, "fact")} from "${note.title ?? "Visit note"}" (${conflicts.filter(Boolean).length} conflicts)`,
      after: { facts: facts.length, conflicts: conflicts.filter(Boolean).length, dropped },
      metadata: { model: result.model, ...result.usage },
    },
    ctx.supabase,
  );
  return { note: data, reused: false };
}

async function clinicStaff(ctx) {
  const { data } = await ctx.supabase.from("profiles").select("id, full_name").eq("clinic_id", ctx.clinic.id).eq("is_active", true);
  return data ?? [];
}

function confidenceView(confidence) {
  const pct = Math.round(Number(confidence ?? 0) * 100);
  if (pct >= 90) return { confidence: `High confidence · ${pct}%`, confidenceTone: "text-success" };
  if (pct >= 70) return { confidence: `Medium confidence · ${pct}%`, confidenceTone: "text-warning" };
  return { confidence: `Low confidence · ${pct}%`, confidenceTone: "text-danger" };
}

/** Review screen (Stitch screen 15): facts, fresh conflict check, and any stored decisions. */
export async function getReview(ctx, note) {
  const facts = factsOf(note);
  const pending = note.extraction_status === "pending_review";
  const [memory, staff] = await Promise.all([pending ? activeMemory(ctx, note.patient_id) : [], clinicStaff(ctx)]);
  const conflicts = pending ? detectConflicts(facts, memory) : (note.extracted_json?.conflicts ?? []);
  const decisions = new Map((note.extracted_json?.review?.decisions ?? []).map((d) => [d.index, d]));

  return {
    id: note.id,
    patientId: note.patient_id,
    title: note.title || "Visit note",
    status: note.extraction_status,
    readOnly: !pending,
    reviewedAt: note.reviewed_at,
    sourceText: buildSegments(note.raw_text, facts.filter((f) => f.quote_verified)),
    review: facts.map((fact, i) => {
      const conflict = conflicts[i] ?? null;
      const owner = fact.category === "follow_up" ? matchStaff(fact.owner_name, staff) : null;
      const due = fact.category === "follow_up" ? resolveDueDate(fact, note.visit_at) : null;
      return {
        index: fact.index ?? i,
        factCategory: fact.category,
        category: CATEGORY_LABELS[fact.category] ?? "Other",
        tone: CATEGORY_TONES[fact.category] ?? "neutral",
        ...confidenceView(fact.confidence),
        confidenceValue: fact.confidence,
        value: fact.fact_text,
        quoteVerified: Boolean(fact.quote_verified),
        conflict: conflict
          ? { existing: conflict.existing, incoming: conflict.incoming, kind: conflict.kind, cite: conflict.cite_no ? `M${conflict.cite_no}` : null }
          : null,
        meta:
          fact.category === "follow_up"
            ? `Owner: ${owner?.full_name ?? fact.owner_name ?? "Unassigned"} · Due: ${due ? formatShortDate(due, true) : "No due date"}`
            : null,
        decision: decisions.get(fact.index ?? i) ?? null,
      };
    }),
  };
}

/**
 * Applies reviewer decisions atomically through approve_note_review().
 * Returns { result } | { error, status }.
 */
export async function submitReview(ctx, note, decisions) {
  if (note.extraction_status !== "pending_review") {
    return { error: { code: "not_pending", message: "This note is not waiting for review." }, status: 409 };
  }
  const facts = factsOf(note);
  const [memory, staff] = await Promise.all([activeMemory(ctx, note.patient_id), clinicStaff(ctx)]);
  const conflicts = detectConflicts(facts, memory);
  const plan = planReview({ facts, conflicts, decisions, staff, visitAt: note.visit_at });

  const errorKeys = Object.keys(plan.errors);
  if (errorKeys.length) {
    return {
      error: {
        code: "invalid_input",
        message: "Some facts need attention before saving.",
        fields: Object.fromEntries(errorKeys.map((k) => [`fact_${k}`, plan.errors[k]])),
      },
      status: 422,
    };
  }

  const { data, error } = await ctx.supabase.rpc("approve_note_review", {
    p_note_id: note.id,
    p_items: plan.items,
    p_review: { decisions: plan.review, conflicts, reviewed_at: new Date().toISOString() },
  });
  if (error) {
    if (error.code === "55000") return { error: { code: "not_pending", message: "This note was already reviewed." }, status: 409 };
    console.error(`[notes] review save failed: ${error.message}`);
    return { error: { code: "review_failed", message: "Could not save the review. Nothing was changed." }, status: 500 };
  }
  return { result: data };
}
