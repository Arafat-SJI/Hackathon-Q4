import "server-only";
import { askCopilot, createChatSession, endChatSession, loadChatSession } from "@/lib/ai/chat-flow.mjs";
import { generateCopilotAnswer } from "@/lib/ai/copilot";
import { aiConfigured } from "@/lib/ai/openai";
import { logAudit } from "@/lib/audit";
import { CATEGORY_LABELS, CATEGORY_TONES, DEFAULT_TZ, formatDateTime, relativeDay } from "@/lib/db/format";
import { UUID_RE } from "@/lib/db/validation";

export { createChatSession, endChatSession };

const tz = (ctx) => ctx.clinic?.timezone || DEFAULT_TZ;
const QUICK = ["Any allergies?", "Current medications?", "Pending follow-ups?"];

export async function getChatSession(ctx, sessionId, patientId) {
  if (!UUID_RE.test(String(sessionId ?? ""))) return null;
  return loadChatSession(ctx, sessionId, patientId);
}

/** Route-handler entry point: real model only when the user sends a question. */
export function sendQuestion(ctx, patient, input) {
  return askCopilot(ctx, patient, input, {
    answerer: generateCopilotAnswer,
    audit: (entry) => logAudit(entry, ctx.supabase),
    aiReady: aiConfigured(),
  });
}

function sessionTitle(s) {
  const label = s.session_label ? `${s.session_label} — ` : "";
  return `${label}${s.title || "New session"}`;
}

/** Saved sessions for a patient, newest first. */
export async function listSessions(ctx, patientId) {
  const { data, error } = await ctx.supabase
    .from("chat_sessions")
    .select("id, title, session_label, ended_at, created_at, updated_at, author:profiles(full_name), messages:chat_messages(count)")
    .eq("patient_id", patientId)
    .order("updated_at", { ascending: false })
    .limit(50);
  if (error) throw new Error(`Could not load sessions: ${error.message}`);
  const zone = tz(ctx);
  return (data ?? []).map((s) => {
    const answers = Math.floor((s.messages?.[0]?.count ?? 0) / 2);
    return {
      id: s.id,
      title: sessionTitle(s),
      meta: `${s.author?.full_name ?? "Staff"} · ${relativeDay(s.updated_at, zone)} · ${answers} answer${answers === 1 ? "" : "s"}${s.ended_at ? " · Ended" : ""}`,
      ended: Boolean(s.ended_at),
      answers,
    };
  });
}

async function memoryLookup(ctx, ids) {
  if (!ids.length) return new Map();
  const { data } = await ctx.supabase
    .from("memory_items")
    .select("id, cite_no, category, fact_text, status, source_note_id, source_note:visit_notes(title, visit_at)")
    .in("id", ids);
  return new Map((data ?? []).map((m) => [m.id, m]));
}

function exchangeView(ctx, patientId, question, answer, lookup) {
  const zone = tz(ctx);
  const base = `/patients/${patientId}`;
  const parts = (Array.isArray(answer.answer_parts) ? answer.answer_parts : [answer.content]).map((p) =>
    typeof p === "string" ? p : { cite: p.cite, memoryId: p.memory_id, href: `${base}/memory/${p.memory_id}` },
  );
  const citations = Array.isArray(answer.citations) ? answer.citations : [];
  const sources = citations.map((c) => {
    const m = lookup.get(c.memory_id);
    const note = m?.source_note;
    const where = note ? ` (${note.title || "Visit note"}, ${formatDateTime(note.visit_at, zone).split(" · ")[0]})` : " (manual entry)";
    return {
      key: c.cite,
      text: `[${c.cite}] ${CATEGORY_LABELS[c.category] ?? "Other"}: ${c.text}${where}`,
      href: `${base}/memory/${c.memory_id}`,
      noteHref: c.source_note_id ? `${base}/notes/${c.source_note_id}` : null,
      inactive: m && m.status !== "active",
    };
  });
  const retrieved = (answer.retrieved_memory_ids ?? [])
    .map((id) => lookup.get(id))
    .filter(Boolean)
    .map((m) => ({
      cite: `M${m.cite_no}`,
      memoryId: m.id,
      href: `${base}/memory/${m.id}`,
      category: CATEGORY_LABELS[m.category] ?? "Other",
      tone: CATEGORY_TONES[m.category] ?? "neutral",
      text: m.status === "active" ? m.fact_text : `${m.fact_text} (now ${m.status})`,
    }));
  return {
    id: answer.id,
    question: question?.content ?? "",
    answer: parts,
    mobileAnswer: parts,
    cited: citations.length,
    retrievedCount: answer.retrieved_count ?? retrieved.length,
    sources,
    retrieved,
    used: citations.map((c) => ({
      cite: c.cite,
      memoryId: c.memory_id,
      href: `${base}/memory/${c.memory_id}`,
      category: CATEGORY_LABELS[c.category] ?? "Other",
      tone: CATEGORY_TONES[c.category] ?? "neutral",
      text: c.text,
    })),
    model: answer.model,
    when: formatDateTime(answer.created_at, zone),
  };
}

/** Messages of a session paired as question/answer exchanges (view-models). */
async function sessionExchanges(ctx, session, patientId) {
  const { data } = await ctx.supabase
    .from("chat_messages")
    .select("id, role, content, answer_parts, citations, retrieved_memory_ids, retrieved_count, model, created_at")
    .eq("session_id", session.id)
    .order("created_at", { ascending: true })
    .limit(200);
  const messages = data ?? [];
  const ids = new Set();
  for (const m of messages) {
    for (const id of m.retrieved_memory_ids ?? []) ids.add(id);
    for (const c of m.citations ?? []) ids.add(c.memory_id);
  }
  const lookup = await memoryLookup(ctx, [...ids]);
  const exchanges = [];
  let pendingQuestion = null;
  for (const m of messages) {
    if (m.role === "user") pendingQuestion = m;
    else if (m.role === "assistant") {
      exchanges.push(exchangeView(ctx, patientId, pendingQuestion, m, lookup));
      pendingQuestion = null;
    }
  }
  return exchanges;
}

/** Copilot workspace (Stitch screen 19): sessions + the selected (or latest open) session. */
export async function getChatWorkspace(ctx, patient, { sessionId, fresh = false } = {}) {
  const sessions = await listSessions(ctx, patient.id);
  let current = null;
  if (sessionId && UUID_RE.test(sessionId)) current = await loadChatSession(ctx, sessionId, patient.id);
  else if (!fresh) {
    const open = sessions.find((s) => !s.ended);
    if (open) current = await loadChatSession(ctx, open.id, patient.id);
  }
  const exchanges = current ? await sessionExchanges(ctx, current, patient.id) : [];
  return {
    sessions: sessions.map((s) => ({ ...s, active: s.id === current?.id })),
    sessionId: current?.id ?? null,
    sessionTitle: current ? sessionTitle(current) : "New session",
    ended: Boolean(current?.ended_at),
    exchanges,
    quick: QUICK,
  };
}

/** Saved session (Stitch screen 20). */
export async function getSavedSession(ctx, session, patientId) {
  const exchanges = await sessionExchanges(ctx, session, patientId);
  const used = new Map();
  for (const e of exchanges) for (const u of e.used) used.set(u.memoryId, u);
  return {
    id: session.id,
    title: sessionTitle(session),
    ended: Boolean(session.ended_at),
    exchanges,
    used: [...used.values()],
  };
}

/** Light lookup for the top bar on saved-session routes. */
export async function listChatChrome(ctx) {
  const { data } = await ctx.supabase
    .from("chat_sessions")
    .select("id, title, session_label, ended_at, created_at, author:profiles(full_name), messages:chat_messages(count)")
    .order("updated_at", { ascending: false })
    .limit(300);
  const zone = tz(ctx);
  const map = {};
  for (const s of data ?? []) {
    const answers = Math.floor((s.messages?.[0]?.count ?? 0) / 2);
    map[s.id] = {
      title: `${sessionTitle(s)}${s.ended_at ? " (Saved)" : ""}`,
      meta: `${formatDateTime(s.created_at, zone).split(" · ")[0]} · ${s.author?.full_name ?? "Staff"} · ${answers} answer${answers === 1 ? "" : "s"}`,
      ended: Boolean(s.ended_at),
    };
  }
  return map;
}
