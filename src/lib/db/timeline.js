import "server-only";
import { CATEGORY_LABELS, CATEGORY_TONES, DEFAULT_TZ, formatDateTime, formatShortDate } from "@/lib/db/format";
import { NOTE_TYPE_LABELS } from "@/lib/db/notes";

const tz = (ctx) => ctx.clinic?.timezone || DEFAULT_TZ;
const day = (ts, zone) => formatDateTime(ts, zone).split(" · ")[0];
const CHANGE_LABELS = {
  edited: "Edited",
  verified: "Verified",
  forgotten: "Forgotten",
  restored: "Restored",
  superseded: "Superseded",
  created: "Added manually",
};
const SHOWN_STATUSES = ["active", "superseded", "forgotten"];

/**
 * Decision timeline (Stitch screen 18): blocks of { title, author, entries[{ category, tone, text, why }] },
 * newest first. Mixes visit notes (with the decisions/reasons/facts saved from them), memory
 * changes (optional), follow-ups and copilot sessions.
 */
export async function getTimeline(ctx, patientId, { showChanges = true } = {}) {
  const zone = tz(ctx);
  const [notes, memory, revisions, followUps, sessions] = await Promise.all([
    ctx.supabase
      .from("visit_notes")
      .select("id, title, note_type, visit_at, extraction_status, extracted_json, author:profiles!visit_notes_author_id_fkey(full_name)")
      .eq("patient_id", patientId)
      .order("visit_at", { ascending: false })
      .limit(100),
    ctx.supabase
      .from("memory_items")
      .select("id, cite_no, category, fact_text, status, source_note_id, created_at, creator:profiles!memory_items_created_by_fkey(full_name)")
      .eq("patient_id", patientId)
      .in("status", SHOWN_STATUSES)
      .order("cite_no")
      .limit(500),
    showChanges
      ? ctx.supabase
          .from("memory_revisions")
          .select("id, change_type, previous_text, new_text, reason, created_at, memory_id, memory:memory_items!inner(patient_id, category, cite_no, fact_text), actor:profiles(full_name)")
          .eq("memory.patient_id", patientId)
          .in("change_type", ["edited", "verified", "forgotten", "restored", "superseded"])
          .order("created_at", { ascending: false })
          .limit(200)
      : Promise.resolve({ data: [] }),
    ctx.supabase
      .from("follow_ups")
      .select("id, description, due_date, status, owner_name, source_note_id, completed_at, created_at, owner:profiles!follow_ups_owner_id_fkey(full_name), creator:profiles!follow_ups_created_by_fkey(full_name)")
      .eq("patient_id", patientId)
      .order("created_at", { ascending: false })
      .limit(100),
    ctx.supabase
      .from("chat_sessions")
      .select("id, title, session_label, created_at, ended_at, author:profiles(full_name), messages:chat_messages(role, content, created_at)")
      .eq("patient_id", patientId)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);
  for (const r of [notes, memory, revisions, followUps, sessions]) {
    if (r.error) throw new Error(`Could not load the timeline: ${r.error.message}`);
  }

  const blocks = [];
  const memoryByNote = new Map();
  for (const m of memory.data ?? []) {
    const key = m.source_note_id ?? null;
    if (!memoryByNote.has(key)) memoryByNote.set(key, []);
    memoryByNote.get(key).push(m);
  }

  const factEntry = (m) => ({
    key: m.id,
    category: CATEGORY_LABELS[m.category] ?? "Other",
    tone: CATEGORY_TONES[m.category] ?? "neutral",
    text: `${m.fact_text}${m.status === "active" ? "" : ` (${m.status})`}`,
  });

  for (const n of notes.data ?? []) {
    const items = memoryByNote.get(n.id) ?? [];
    const reasons = items.filter((m) => m.category === "reason");
    const entries = [];
    items
      .filter((m) => m.category === "decision")
      .forEach((m, i) => entries.push({ ...factEntry(m), why: reasons[i]?.fact_text ?? null }));
    const pairedReasons = new Set(reasons.slice(0, entries.length).map((r) => r.id));
    for (const m of items) {
      if (m.category === "decision" || pairedReasons.has(m.id)) continue;
      entries.push(factEntry(m));
    }
    if (!entries.length) {
      const pending = Array.isArray(n.extracted_json?.facts) ? n.extracted_json.facts.length : 0;
      entries.push({
        key: `${n.id}-status`,
        category: "Note",
        tone: "neutral",
        text:
          n.extraction_status === "pending_review"
            ? `${pending} extracted fact${pending === 1 ? "" : "s"} waiting for review`
            : n.extraction_status === "approved" || n.extraction_status === "rejected"
              ? "Reviewed; no memory saved from this note"
              : "Not extracted yet",
      });
    }
    blocks.push({
      key: `note-${n.id}`,
      at: n.visit_at,
      title: `${day(n.visit_at, zone)} · ${n.title || `${NOTE_TYPE_LABELS[n.note_type] ?? "Visit"} note`}`,
      author: n.author?.full_name ?? "Unknown author",
      href: `/patients/${patientId}/notes/${n.id}`,
      entries,
    });
  }

  // Manually added memory, grouped by day.
  const manual = new Map();
  for (const m of memoryByNote.get(null) ?? []) {
    const key = day(m.created_at, zone);
    if (!manual.has(key)) manual.set(key, { at: m.created_at, authors: new Set(), entries: [] });
    const group = manual.get(key);
    group.authors.add(m.creator?.full_name ?? "Staff");
    group.entries.push(factEntry(m));
  }
  for (const [key, g] of manual) {
    blocks.push({ key: `manual-${key}`, at: g.at, title: `${key} · Memory recorded`, author: [...g.authors].join(", "), entries: g.entries });
  }

  // Memory changes, grouped by day.
  const changes = new Map();
  for (const r of revisions.data ?? []) {
    const key = day(r.created_at, zone);
    if (!changes.has(key)) changes.set(key, { at: r.created_at, authors: new Set(), entries: [] });
    const group = changes.get(key);
    group.authors.add(r.actor?.full_name ?? "Staff");
    const label = CHANGE_LABELS[r.change_type] ?? r.change_type;
    const text =
      r.change_type === "edited"
        ? `${label} [M${r.memory.cite_no}]: "${r.previous_text}" → "${r.new_text}"`
        : `${label} [M${r.memory.cite_no}]: ${r.previous_text ?? r.new_text ?? r.memory.fact_text}`;
    group.entries.push({
      key: r.id,
      category: CATEGORY_LABELS[r.memory.category] ?? "Other",
      tone: r.change_type === "forgotten" ? "danger" : CATEGORY_TONES[r.memory.category] ?? "neutral",
      text,
      why: r.reason && r.change_type !== "superseded" ? r.reason : null,
    });
  }
  for (const [key, g] of changes) {
    blocks.push({ key: `changes-${key}`, at: g.at, title: `${key} · Memory changes`, author: [...g.authors].join(", "), entries: g.entries });
  }

  // Follow-ups not already shown with their source note, and completions.
  for (const f of followUps.data ?? []) {
    const owner = f.owner?.full_name ?? f.owner_name ?? "Unassigned";
    const due = f.due_date ? `due ${formatShortDate(f.due_date, true)}` : "no due date";
    if (!f.source_note_id) {
      blocks.push({
        key: `fu-${f.id}`,
        at: f.created_at,
        title: `${day(f.created_at, zone)} · Follow-up added`,
        author: f.creator?.full_name ?? "Staff",
        entries: [{ key: f.id, category: "Follow-up", tone: "followup", text: `${f.description} (${owner}, ${due})` }],
      });
    }
    if (f.status === "completed" && f.completed_at) {
      blocks.push({
        key: `fu-done-${f.id}`,
        at: f.completed_at,
        title: `${day(f.completed_at, zone)} · Follow-up completed`,
        author: owner,
        entries: [{ key: `${f.id}-done`, category: "Follow-up", tone: "success", text: f.description }],
      });
    }
  }

  for (const s of sessions.data ?? []) {
    const questions = (s.messages ?? [])
      .filter((m) => m.role === "user")
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .slice(0, 5);
    if (!questions.length) continue;
    blocks.push({
      key: `chat-${s.id}`,
      at: s.created_at,
      title: `${day(s.created_at, zone)} · Copilot: ${s.session_label ? `${s.session_label} — ` : ""}${s.title || "session"}`,
      author: s.author?.full_name ?? "Staff",
      href: `/patients/${patientId}/chat/${s.id}`,
      entries: questions.map((q, i) => ({ key: `${s.id}-${i}`, category: "Copilot", tone: "info", text: q.content })),
    });
  }

  return blocks.sort((a, b) => new Date(b.at) - new Date(a.at));
}
