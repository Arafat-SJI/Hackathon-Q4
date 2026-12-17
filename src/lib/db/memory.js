import "server-only";
import { locateQuote, markFor } from "@/lib/ai/extraction-core.mjs";
import { logAudit } from "@/lib/audit";
import { CATEGORY_LABELS, CATEGORY_TONES, DEFAULT_TZ, formatDateTime, relativeDay } from "@/lib/db/format";
import { UUID_RE } from "@/lib/db/validation";

const ITEM_SELECT =
  "id, clinic_id, patient_id, cite_no, category, title, fact_text, details, status, verified, verified_at, confidence, " +
  "source_note_id, source_quote, supersedes_id, forgotten_at, forget_reason, created_at, updated_at, " +
  "verifier:profiles!memory_items_verified_by_fkey(full_name), creator:profiles!memory_items_created_by_fkey(full_name), " +
  "forgetter:profiles!memory_items_forgotten_by_fkey(full_name), source_note:visit_notes(id, title, visit_at, raw_text, author:profiles!visit_notes_author_id_fkey(full_name))";

// Count tiles on the Memory Panel (Stitch screen 16). Owner/preference/other fold into Context.
const COUNT_TILES = [
  ["allergy", "Allergy", ["allergy"]],
  ["medication", "Meds", ["medication"]],
  ["decision", "Decisions", ["decision"]],
  ["reason", "Reasons", ["reason"]],
  ["followup", "Follow-up", ["follow_up"]],
  ["context", "Context", ["context", "owner", "preference", "other"]],
];

const STATUS_VIEW = {
  active: (verified) => (verified ? ["Verified", "success"] : ["Unverified", "warning"]),
  pending_review: () => ["Pending review", "warning"],
  superseded: () => ["Superseded", "neutral"],
  forgotten: () => ["Forgotten", "danger"],
  rejected: () => ["Rejected", "neutral"],
};

const tz = (ctx) => ctx.clinic?.timezone || DEFAULT_TZ;
const dayOf = (ts, zone) => formatDateTime(ts, zone).split(" · ")[0];

/** "...patient reports <mark>Penicillin allergy…</mark>; avoid…" from the source note. */
export function quoteSegments(rawText, quote, category, pad = 40) {
  if (!quote) return [];
  const mark = markFor(category);
  const hit = rawText ? locateQuote(rawText, quote) : null;
  if (!hit) return [{ mark, text: quote }];
  const start = Math.max(0, hit.start - pad);
  const end = Math.min(rawText.length, hit.end + pad);
  return [
    `${start > 0 ? "..." : ""}${rawText.slice(start, hit.start)}`,
    { mark, text: rawText.slice(hit.start, hit.end) },
    `${rawText.slice(hit.end, end)}${end < rawText.length ? "..." : ""}`,
  ].filter((s) => s !== "");
}

function sourceLabel(row, zone) {
  const note = row.source_note;
  const by = row.verified ? ` · Verified by ${row.verifier?.full_name ?? "staff"}` : "";
  if (note) return `Source: ${note.title || "Visit note"} (${dayOf(note.visit_at, zone).replace(/, \d{4}$/, "")})${by}`;
  return `Source: entered manually by ${row.creator?.full_name ?? "staff"}${by}`;
}

/** memory_items row -> view-model with the field names the Stitch memory components use. */
function toItem(row, zone, { usage = 0 } = {}) {
  const [status, statusTone] = (STATUS_VIEW[row.status] ?? STATUS_VIEW.rejected)(row.verified);
  return {
    id: row.id,
    cite: `M${row.cite_no}`,
    categoryKey: row.category,
    category: CATEGORY_LABELS[row.category] ?? "Other",
    tone: CATEGORY_TONES[row.category] ?? "neutral",
    statusKey: row.status,
    status,
    statusTone,
    verified: row.verified,
    confidence: row.confidence != null ? `${Math.round(Number(row.confidence) * 100)}% confidence` : "Manual entry",
    text: row.fact_text,
    title: row.title || row.fact_text,
    rawTitle: row.title ?? "",
    source: sourceLabel(row, zone),
    sourceNoteId: row.source_note?.id ?? null,
    needsVerify: row.status === "active" && !row.verified,
    quote: quoteSegments(row.source_note?.raw_text, row.source_quote, row.category),
    created: `Created: ${dayOf(row.created_at, zone)} ${row.source_note_id ? "via AI extraction (reviewed)" : "manually"}`,
    verifiedBy: row.verified ? `Verified by: ${row.verifier?.full_name ?? "staff"}` : "Not verified yet",
    citedIn: `Cited in: ${usage} Copilot answer${usage === 1 ? "" : "s"}`,
    forgetReason: row.status === "forgotten" ? row.forget_reason : null,
  };
}

export async function loadMemoryRow(ctx, memoryId, patientId) {
  if (!UUID_RE.test(String(memoryId ?? ""))) return null;
  let request = ctx.supabase.from("memory_items").select(ITEM_SELECT).eq("id", memoryId);
  if (patientId) request = request.eq("patient_id", patientId);
  const { data, error } = await request.maybeSingle();
  if (error) throw new Error(`Could not load the memory item: ${error.message}`);
  return data;
}

async function usageCounts(ctx, ids) {
  if (!ids.length) return new Map();
  const { data } = await ctx.supabase
    .from("audit_logs")
    .select("memory_id")
    .eq("action", "memory.cited")
    .in("memory_id", ids)
    .limit(2000);
  const map = new Map();
  for (const r of data ?? []) map.set(r.memory_id, (map.get(r.memory_id) ?? 0) + 1);
  return map;
}

const LIST_STATUSES = {
  active: ["active", "pending_review"],
  all: ["active", "pending_review", "superseded", "forgotten"],
  forgotten: ["forgotten"],
  superseded: ["superseded"],
};

/**
 * Memory Panel: items + category counts (active items only).
 * filters: { status: 'active'|'all'|'forgotten'|'superseded', category, q }.
 */
export async function listMemory(ctx, patientId, { status = "active", category = "", q = "" } = {}) {
  const zone = tz(ctx);
  const statuses = LIST_STATUSES[status] ?? LIST_STATUSES.active;
  let request = ctx.supabase
    .from("memory_items")
    .select(ITEM_SELECT)
    .eq("patient_id", patientId)
    .in("status", statuses)
    .order("status")
    .order("cite_no", { ascending: false })
    .limit(300);
  if (category && CATEGORY_LABELS[category]) request = request.eq("category", category);
  const term = String(q ?? "").replace(/[\\%_,()*"']/g, " ").trim().slice(0, 80);
  if (term) request = request.or(`fact_text.ilike.%${term}%,title.ilike.%${term}%`);

  const [{ data, error }, counts] = await Promise.all([
    request,
    ctx.supabase.from("memory_items").select("category").eq("patient_id", patientId).eq("status", "active").limit(1000),
  ]);
  if (error) throw new Error(`Could not load memory: ${error.message}`);

  const byCategory = {};
  for (const r of counts.data ?? []) byCategory[r.category] = (byCategory[r.category] ?? 0) + 1;
  const usage = await usageCounts(ctx, (data ?? []).map((r) => r.id));
  return {
    counts: COUNT_TILES.map(([tone, label, cats]) => [tone, cats.reduce((n, c) => n + (byCategory[c] ?? 0), 0), label]),
    items: (data ?? []).map((row) => toItem(row, zone, { usage: usage.get(row.id) ?? 0 })),
  };
}

const REVISION_TITLES = {
  created: () => "Created manually",
  extracted: (r) =>
    `Created by AI extraction${r.new_json?.confidence != null ? ` · ${Math.round(Number(r.new_json.confidence) * 100)}% confidence` : ""}`,
  approved: (r) => (r.reason ? `Approved during review (${r.reason.toLowerCase()})` : "Approved during review"),
  edited: (r) => `Edited from "${r.previous_text ?? ""}" → "${r.new_text ?? ""}"`,
  verified: () => "Verified",
  forgotten: () => "Forgotten",
  restored: () => "Restored to active memory",
  superseded: (r) => `Superseded by "${r.new_text ?? "a newer fact"}"`,
  rejected: () => "Rejected",
};

/** Memory detail (Stitch screen 17): source quote, copilot usage, change history. */
export async function getMemoryDetail(ctx, row) {
  const zone = tz(ctx);
  const [revisions, cited] = await Promise.all([
    ctx.supabase
      .from("memory_revisions")
      .select("id, change_type, previous_text, new_text, new_json, reason, created_at, actor:profiles(full_name)")
      .eq("memory_id", row.id)
      .order("created_at", { ascending: false })
      .limit(100),
    ctx.supabase
      .from("chat_messages")
      .select("id, session_id, created_at, session:chat_sessions(title, patient_id), author:profiles(full_name)")
      .eq("role", "assistant")
      .filter("citations", "cs", JSON.stringify([{ memory_id: row.id }]))
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  // The question for each cited answer is the user message just before it in the session.
  const answers = cited.data ?? [];
  const questions = new Map();
  if (answers.length) {
    const { data: userRows } = await ctx.supabase
      .from("chat_messages")
      .select("session_id, content, created_at")
      .eq("role", "user")
      .in("session_id", [...new Set(answers.map((a) => a.session_id))])
      .order("created_at", { ascending: true })
      .limit(500);
    for (const a of answers) {
      const prior = (userRows ?? []).filter((u) => u.session_id === a.session_id && u.created_at <= a.created_at);
      questions.set(a.id, prior.at(-1)?.content ?? "Copilot question");
    }
  }

  const note = row.source_note;
  const item = toItem(row, zone, { usage: answers.length });
  return {
    ...item,
    detailQuote: item.quote.length ? item.quote : [row.fact_text],
    from: note
      ? `From: ${note.title || "Visit note"} · ${dayOf(note.visit_at, zone)} · Author: ${note.author?.full_name ?? "Unknown"}`
      : `From: manual entry · ${dayOf(row.created_at, zone)} · ${row.creator?.full_name ?? "staff"}`,
    sourceNoteHref: note ? `/patients/${row.patient_id}/notes/${note.id}` : null,
    usedIn: answers.map((a) => ({
      q: questions.get(a.id),
      meta: `${a.session?.title ?? "Copilot session"} · ${a.author?.full_name ?? "staff"} · ${relativeDay(a.created_at, zone)}`,
      sessionId: a.session_id,
      key: a.id,
    })),
    history: (revisions.data ?? []).map((r) => ({
      key: r.id,
      title: `${(REVISION_TITLES[r.change_type] ?? (() => r.change_type))(r)}${r.actor?.full_name && ["verified", "forgotten", "restored", "created"].includes(r.change_type) ? ` by ${r.actor.full_name}` : ""}`,
      meta: [formatDateTime(r.created_at, zone), r.reason && r.change_type !== "approved" ? `Reason: ${r.reason}` : null]
        .filter(Boolean)
        .join(" · "),
    })),
  };
}

/** Light lookup for the top bar on memory detail routes. */
export async function listMemoryChrome(ctx) {
  const { data } = await ctx.supabase
    .from("memory_items")
    .select("id, category, title, fact_text, status, verified")
    .in("status", ["active", "pending_review", "superseded", "forgotten"])
    .order("created_at", { ascending: false })
    .limit(1000);
  const map = {};
  for (const r of data ?? []) {
    const [status, statusTone] = (STATUS_VIEW[r.status] ?? STATUS_VIEW.rejected)(r.verified);
    map[r.id] = {
      title: r.title || r.fact_text,
      category: CATEGORY_LABELS[r.category] ?? "Other",
      tone: CATEGORY_TONES[r.category] ?? "neutral",
      status,
      statusTone,
      statusKey: r.status,
      verified: r.verified,
    };
  }
  return map;
}

async function writeRevision(ctx, row, entry) {
  const { error } = await ctx.supabase.from("memory_revisions").insert({
    clinic_id: ctx.clinic.id,
    memory_id: row.id,
    actor_id: ctx.user.id,
    ...entry,
  });
  if (error) console.error(`[memory] revision write failed: ${error.message}`);
}

function audit(ctx, row, action, summary, before, after) {
  return logAudit(
    {
      clinicId: ctx.clinic.id,
      actorId: ctx.user.id,
      patientId: row.patient_id,
      memoryId: row.id,
      noteId: row.source_note_id ?? null,
      entityType: "memory_item",
      entityId: row.id,
      action,
      summary,
      before,
      after,
    },
    ctx.supabase,
  );
}

const short = (s) => (String(s).length > 80 ? `${String(s).slice(0, 77)}...` : String(s));

/** Conditional update: only applies when the row is still in `fromStatuses` (no lost updates). */
async function guardedUpdate(ctx, row, fromStatuses, update) {
  const { data, error } = await ctx.supabase
    .from("memory_items")
    .update(update)
    .eq("id", row.id)
    .in("status", fromStatuses)
    .select("id")
    .maybeSingle();
  if (error) return { error: { code: "update_failed", message: "Could not save the change. Please try again." }, status: 500 };
  if (!data) return { error: { code: "conflict", message: "This item changed in the meantime. Reload and try again." }, status: 409 };
  return { ok: true };
}

/** Manual add (POST /api/patients/[id]/memory). */
export async function addMemory(ctx, patient, value) {
  const { data, error } = await ctx.supabase
    .from("memory_items")
    .insert({
      clinic_id: ctx.clinic.id,
      patient_id: patient.id,
      category: value.category,
      title: value.title || null,
      fact_text: value.fact_text,
      status: "active",
      verified: false,
      created_by: ctx.user.id,
      is_demo: Boolean(patient.isDemo),
    })
    .select("id, patient_id, cite_no, category, fact_text, source_note_id")
    .single();
  if (error) return { error: { code: "create_failed", message: "Could not add the memory item." }, status: 500 };
  await writeRevision(ctx, data, { change_type: "created", new_text: data.fact_text, reason: value.reason || null });
  await audit(ctx, data, "memory.created", `Added ${CATEGORY_LABELS[data.category]} memory [M${data.cite_no}] "${short(data.fact_text)}" manually`, null, {
    category: data.category,
    fact_text: data.fact_text,
  });
  return { item: data };
}

export async function editMemory(ctx, row, value) {
  if (row.status !== "active") return { error: { code: "not_editable", message: "Only active memory can be edited." }, status: 409 };
  const update = {};
  for (const key of ["fact_text", "title", "category"]) {
    if (key in value && value[key] !== (row[key] ?? (key === "title" ? "" : null))) update[key] = value[key] || (key === "title" ? null : value[key]);
  }
  if (!Object.keys(update).length) return { unchanged: true };
  const done = await guardedUpdate(ctx, row, ["active"], update);
  if (done.error) return done;
  const before = { fact_text: row.fact_text, title: row.title, category: row.category };
  const after = { ...before, ...update };
  await writeRevision(ctx, row, {
    change_type: "edited",
    previous_text: row.fact_text,
    new_text: after.fact_text,
    previous_json: before,
    new_json: after,
    reason: value.reason,
  });
  await audit(ctx, row, "memory.edited", `Edited [M${row.cite_no}] "${short(row.fact_text)}" → "${short(after.fact_text)}" (Reason: ${value.reason})`, before, after);
  return { ok: true };
}

export async function verifyMemory(ctx, row) {
  if (row.status !== "active") return { error: { code: "not_active", message: "Only active memory can be verified." }, status: 409 };
  if (row.verified) return { unchanged: true };
  const done = await guardedUpdate(ctx, row, ["active"], {
    verified: true,
    verified_by: ctx.user.id,
    verified_at: new Date().toISOString(),
  });
  if (done.error) return done;
  await writeRevision(ctx, row, { change_type: "verified", new_text: row.fact_text });
  await audit(ctx, row, "memory.verified", `Verified [M${row.cite_no}] "${short(row.fact_text)}"`, { verified: false }, { verified: true });
  return { ok: true };
}

export async function forgetMemory(ctx, row, reason) {
  if (!["active", "pending_review", "superseded"].includes(row.status)) {
    return { error: { code: "not_forgettable", message: "This item is already forgotten." }, status: 409 };
  }
  const done = await guardedUpdate(ctx, row, [row.status], {
    status: "forgotten",
    forgotten_at: new Date().toISOString(),
    forgotten_by: ctx.user.id,
    forget_reason: reason,
  });
  if (done.error) return done;
  await writeRevision(ctx, row, { change_type: "forgotten", previous_text: row.fact_text, reason, previous_json: { status: row.status } });
  await audit(ctx, row, "memory.forgotten", `Forgot [M${row.cite_no}] "${short(row.fact_text)}" (Reason: ${reason})`, { status: row.status }, {
    status: "forgotten",
    reason,
  });
  return { ok: true };
}

export async function restoreMemory(ctx, row, reason) {
  if (row.status !== "forgotten") return { error: { code: "not_forgotten", message: "Only forgotten items can be restored." }, status: 409 };
  const done = await guardedUpdate(ctx, row, ["forgotten"], { status: "active", forgotten_at: null, forgotten_by: null });
  if (done.error) return done;
  await writeRevision(ctx, row, { change_type: "restored", new_text: row.fact_text, reason: reason || null });
  await audit(ctx, row, "memory.restored", `Restored [M${row.cite_no}] "${short(row.fact_text)}"${reason ? ` (Reason: ${reason})` : ""}`, { status: "forgotten" }, {
    status: "active",
  });
  return { ok: true };
}
