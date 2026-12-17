// Copilot chat flow: session handling, memory-first retrieval, answer validation and
// persistence. Plain module: the model call (`answerer`) and the audit writer (`audit`)
// are injected, so tests run the real persistence path with a stubbed answer.
import { MAX_HISTORY_MESSAGES, citeOf, normalizeQuestion, notRecordedAnswer, parseCopilotAnswer } from "./copilot-core.mjs";
import { retrieveMemory } from "./retrieve.js";

export const QUESTION_MAX = 500;
const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

const fail = (status, code, message) => ({ error: { code, message }, status });

export async function createChatSession(ctx, patient, { title, session_label } = {}) {
  const { data, error } = await ctx.supabase
    .from("chat_sessions")
    .insert({
      clinic_id: ctx.clinic.id,
      patient_id: patient.id,
      title: title ? clip(String(title).trim(), 120) : null,
      session_label: session_label ? clip(String(session_label).trim(), 40) : null,
      created_by: ctx.user.id,
      is_demo: Boolean(patient.isDemo),
    })
    .select("id, patient_id, title, session_label, ended_at, created_at")
    .single();
  if (error) return fail(500, "create_failed", "Could not start a new session.");
  return { session: data };
}

export async function loadChatSession(ctx, sessionId, patientId) {
  let request = ctx.supabase
    .from("chat_sessions")
    .select("id, patient_id, title, session_label, ended_at, created_at, created_by")
    .eq("id", sessionId);
  if (patientId) request = request.eq("patient_id", patientId);
  const { data, error } = await request.maybeSingle();
  if (error) throw new Error(`Could not load the session: ${error.message}`);
  return data;
}

export async function endChatSession(ctx, session) {
  if (session.ended_at) return { session };
  const { data, error } = await ctx.supabase
    .from("chat_sessions")
    .update({ ended_at: new Date().toISOString() })
    .eq("id", session.id)
    .select("id, patient_id, title, session_label, ended_at, created_at")
    .single();
  if (error) return fail(500, "update_failed", "Could not end the session.");
  return { session: data };
}

/** Previous identical question in this session whose cited memory is all still active. */
async function cachedAnswer(ctx, sessionId, question, messages) {
  const wanted = normalizeQuestion(question);
  for (let i = messages.length - 2; i >= 0; i--) {
    const m = messages[i];
    const next = messages[i + 1];
    if (m.role !== "user" || next?.role !== "assistant" || normalizeQuestion(m.content) !== wanted) continue;
    const ids = (next.citations ?? []).map((c) => c.memory_id).filter(Boolean);
    if (ids.length) {
      const { data } = await ctx.supabase.from("memory_items").select("id").in("id", ids).eq("status", "active");
      if ((data ?? []).length !== new Set(ids).size) return null;
    }
    return next;
  }
  return null;
}

/**
 * Memory-first answer: retrieve -> (maybe) model -> validate citations -> persist.
 * deps: { answerer({ question, items, history }) -> { raw, model, usage }, audit(entry), aiReady }.
 * Returns { session, question, message, retrieved, reused, model_called } | { error, status }.
 */
export async function askCopilot(ctx, patient, { sessionId, question }, { answerer, audit, aiReady = true }) {
  const text = String(question ?? "").replace(/\s+/g, " ").trim();
  if (text.length < 2) return fail(422, "invalid_input", "Type a question first.");
  if (text.length > QUESTION_MAX) return fail(422, "invalid_input", `Questions are limited to ${QUESTION_MAX} characters.`);

  let session;
  if (sessionId) {
    session = await loadChatSession(ctx, sessionId, patient.id);
    if (!session) return fail(404, "not_found", "Session not found.");
    if (session.ended_at) return fail(409, "session_ended", "This session has ended. Start a new session to ask more.");
  }

  let messages = [];
  if (session) {
    const { data } = await ctx.supabase
      .from("chat_messages")
      .select("id, role, content, answer_parts, citations, retrieved_memory_ids, retrieved_count, model, created_at")
      .eq("session_id", session.id)
      .order("created_at", { ascending: true })
      .limit(200);
    messages = data ?? [];
    const cached = await cachedAnswer(ctx, session.id, text, messages);
    if (cached) return { session, question: text, message: cached, retrieved: [], reused: true, model_called: false };
  }

  const retrieval = await retrieveMemory(ctx.supabase, { clinicId: ctx.clinic.id, patientId: patient.id, question: text });
  const items = retrieval.items;

  let parsed;
  let model = null;
  let usage = { prompt_tokens: null, completion_tokens: null };
  let modelCalled = false;
  if (!retrieval.relevant || !items.length) {
    parsed = notRecordedAnswer();
  } else {
    if (!aiReady) return fail(503, "ai_not_configured", "The copilot is not configured on the server.");
    try {
      modelCalled = true;
      const result = await answerer({
        question: text,
        items,
        history: messages.filter((m) => m.role !== "system").slice(-MAX_HISTORY_MESSAGES),
      });
      parsed = parseCopilotAnswer(result.raw, items);
      model = result.model ?? null;
      usage = result.usage ?? usage;
    } catch (error) {
      console.error(`[copilot] answer failed: ${error?.name ?? "Error"}`);
      return fail(502, "ai_failed", "The copilot could not answer right now. Please try again.");
    }
  }

  if (!session) {
    const created = await createChatSession(ctx, patient, { title: clip(text, 60) });
    if (created.error) return created;
    session = created.session;
  }

  const { error: userError } = await ctx.supabase.from("chat_messages").insert({
    clinic_id: ctx.clinic.id,
    session_id: session.id,
    role: "user",
    content: text,
    created_by: ctx.user.id,
  });
  if (userError) return fail(500, "save_failed", "Could not save the question.");

  const { data: message, error: answerError } = await ctx.supabase
    .from("chat_messages")
    .insert({
      clinic_id: ctx.clinic.id,
      session_id: session.id,
      role: "assistant",
      content: parsed.content,
      answer_parts: parsed.answer_parts,
      citations: parsed.citations,
      retrieved_memory_ids: items.map((m) => m.id),
      retrieved_count: items.length,
      model,
      prompt_tokens: usage.prompt_tokens,
      completion_tokens: usage.completion_tokens,
      created_by: ctx.user.id,
    })
    .select("id, role, content, answer_parts, citations, retrieved_memory_ids, retrieved_count, model, created_at")
    .single();
  if (answerError) return fail(500, "save_failed", "Could not save the answer.");

  if (!session.title) {
    await ctx.supabase.from("chat_sessions").update({ title: clip(text, 60) }).eq("id", session.id);
    session = { ...session, title: clip(text, 60) };
  } else {
    await ctx.supabase.from("chat_sessions").update({ updated_at: new Date().toISOString() }).eq("id", session.id);
  }

  const base = { clinicId: ctx.clinic.id, actorId: ctx.user.id, patientId: patient.id };
  for (const c of parsed.citations) {
    await audit({
      ...base,
      memoryId: c.memory_id,
      noteId: c.source_note_id,
      entityType: "chat",
      entityId: message.id,
      action: "memory.cited",
      summary: `Cited [${c.cite}] in a copilot answer to "${clip(text, 80)}"`,
      metadata: { session_id: session.id },
    });
  }
  await audit({
    ...base,
    entityType: "chat",
    entityId: message.id,
    action: "chat.answered",
    summary: `Copilot answered "${clip(text, 80)}" (${parsed.citations.length} citations, ${items.length} retrieved)`,
    metadata: {
      session_id: session.id,
      model,
      ...usage,
      retrieved: items.length,
      cited: parsed.citations.map((c) => c.cite),
      dropped: parsed.dropped,
      insufficient_memory: parsed.insufficient_memory,
    },
  });

  return {
    session,
    question: text,
    message,
    retrieved: items.map((m) => ({ cite: citeOf(m), memory_id: m.id, category: m.category, text: m.fact_text, reason: m.reason })),
    reused: false,
    model_called: modelCalled,
  };
}
