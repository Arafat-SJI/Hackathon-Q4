import "server-only";
import { askCopilot, createChatSession } from "@/lib/ai/chat-flow.mjs";
import { generateCopilotAnswer } from "@/lib/ai/copilot";
import { extractFacts } from "@/lib/ai/extract";
import { aiConfigured } from "@/lib/ai/openai";
import { logAudit } from "@/lib/audit";
import { CATEGORY_LABELS, CATEGORY_TONES, DEFAULT_TZ, formatDateTime, roleLabelOf } from "@/lib/db/format";
import { createNote, runNoteExtraction, submitReview } from "@/lib/db/notes";
import { getPatient } from "@/lib/db/patients";
import {
  DEMO_BASELINE_MEMORY,
  DEMO_NOTE_TEXT,
  DEMO_NOTE_TITLE,
  DEMO_PATIENT_CODE,
  DEMO_QUESTION,
  DEMO_STORED_EXTRACTION,
  deterministicAnswer,
} from "@/lib/seed/demo-session.mjs";
import { buildSamplePatientRows } from "@/lib/seed/sample-patients.mjs";
import { createAdminClient } from "@/lib/supabase/admin";

export { DEMO_QUESTION };

const STORED_MODEL = "stored-extraction";
const fail = (status, code, message) => ({ error: { code, message }, status });
const tz = (ctx) => ctx.clinic?.timezone || DEFAULT_TZ;

/** Stored extraction "extractor" (no model call, no tokens). */
const storedExtractor = async () => ({
  raw: DEMO_STORED_EXTRACTION,
  model: STORED_MODEL,
  usage: { prompt_tokens: null, completion_tokens: null },
});

async function findDemoPatientRow(ctx) {
  const { data, error } = await ctx.supabase
    .from("patients")
    .select("id, is_demo, archived_at")
    .eq("clinic_id", ctx.clinic.id)
    .eq("patient_code", DEMO_PATIENT_CODE)
    .maybeSingle();
  if (error) throw new Error(`Could not look up the demo patient: ${error.message}`);
  return data;
}

async function demoPatient(ctx) {
  const row = await findDemoPatientRow(ctx);
  if (!row?.is_demo) return null;
  return getPatient(ctx, row.id);
}

async function latestDemoNote(ctx, patientId) {
  const { data } = await ctx.supabase
    .from("visit_notes")
    .select("id, title, extraction_status, extraction_model, reviewed_at, created_at")
    .eq("patient_id", patientId)
    .eq("is_demo", true)
    .eq("title", DEMO_NOTE_TITLE)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data;
}

async function latestSession(ctx, patientId, label) {
  const { data } = await ctx.supabase
    .from("chat_sessions")
    .select("id, title, session_label, ended_at, created_at, author:profiles(full_name)")
    .eq("patient_id", patientId)
    .eq("is_demo", true)
    .eq("session_label", label)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data;
}

async function demoAudit(ctx, action, patientId, summary, metadata) {
  await logAudit(
    {
      clinicId: ctx.clinic.id,
      actorId: ctx.user.id,
      patientId,
      entityType: "demo",
      entityId: patientId,
      action,
      summary,
      metadata,
    },
    ctx.supabase,
  );
}

/**
 * Resets Ayesha Rahman (P-0012) to the pre-demo baseline. Service role, but every
 * query is pinned to the caller's clinic, that one patient, and is_demo rows only.
 */
export async function resetDemo(ctx) {
  const admin = createAdminClient();
  const clinicId = ctx.clinic.id;
  let row = await findDemoPatientRow(ctx);
  if (row && !row.is_demo) {
    return fail(409, "code_in_use", `${DEMO_PATIENT_CODE} belongs to a real patient in this clinic, so the demo cannot reset it.`);
  }

  if (!row) {
    const [sample] = buildSamplePatientRows({ clinicId, createdBy: ctx.user.id, doctorId: ctx.user.id }).filter(
      (p) => p.patient_code === DEMO_PATIENT_CODE,
    );
    const { data, error } = await admin.from("patients").insert(sample).select("id, is_demo, archived_at").single();
    if (error) return fail(500, "reset_failed", "Could not create the demo patient.");
    row = data;
  } else if (row.archived_at) {
    await admin.from("patients").update({ archived_at: null }).eq("id", row.id).eq("clinic_id", clinicId);
  }

  const scoped = (table) => admin.from(table).delete().eq("clinic_id", clinicId).eq("patient_id", row.id).eq("is_demo", true);
  for (const table of ["chat_sessions", "follow_ups", "memory_items", "visit_notes"]) {
    const { error } = await scoped(table);
    if (error) {
      console.error(`[demo] reset failed on ${table}: ${error.message}`);
      return fail(500, "reset_failed", "Could not reset the demo data. Nothing outside the demo patient was touched.");
    }
  }

  const now = new Date().toISOString();
  for (const item of DEMO_BASELINE_MEMORY) {
    const { data: created, error } = await admin
      .from("memory_items")
      .insert({
        ...item,
        clinic_id: clinicId,
        patient_id: row.id,
        status: "active",
        verified: true,
        verified_by: ctx.user.id,
        verified_at: now,
        confidence: 1,
        created_by: ctx.user.id,
        is_demo: true,
      })
      .select("id, fact_text")
      .single();
    if (error) return fail(500, "reset_failed", "Could not restore the baseline memory.");
    await admin.from("memory_revisions").insert({
      clinic_id: clinicId,
      memory_id: created.id,
      actor_id: ctx.user.id,
      change_type: "created",
      new_text: created.fact_text,
      reason: "Demo baseline",
    });
  }

  await demoAudit(ctx, "demo.reset", row.id, "Reset Ayesha Rahman to the pre-demo baseline", {
    baseline_items: DEMO_BASELINE_MEMORY.length,
  });
  return { patientId: row.id };
}

/** Session A: save the consultation note, extract (stored by default), approve, open the "Session A" chat session. */
export async function runSessionA(ctx, { live = false } = {}) {
  const patient = await demoPatient(ctx);
  if (!patient) return fail(409, "not_ready", "Reset the demo first to create the demo patient.");
  const existing = await latestDemoNote(ctx, patient.id);
  if (existing) return fail(409, "already_recorded", "Session A is already recorded. Reset the demo to run it again.");
  if (live && !aiConfigured()) return fail(503, "ai_not_configured", "Live AI is not configured on the server. Use the stored extraction.");

  const created = await createNote(ctx, patient, {
    title: DEMO_NOTE_TITLE,
    note_type: "consultation",
    raw_text: DEMO_NOTE_TEXT,
  });
  if (created.error) return { error: created.error, status: 500 };

  const extracted = await runNoteExtraction(ctx, created.note, { extractor: live ? extractFacts : storedExtractor });
  if (extracted.error) return extracted;

  const { note } = extracted;
  const facts = note.extracted_json?.facts ?? [];
  const decisions = facts.map((_f, index) => ({ index, action: "approve", resolution: "replace" }));
  const reviewed = await submitReview(ctx, note, decisions);
  if (reviewed.error) return reviewed;

  const session = await createChatSession(ctx, patient, {
    title: `${DEMO_NOTE_TITLE} recorded by ${ctx.profile.full_name || "staff"}`,
    session_label: "Session A",
  });
  if (session.error) return session;

  await demoAudit(ctx, "demo.session_a", patient.id, `Demo Session A recorded ${facts.length} facts (${live ? "live AI" : "stored extraction"})`, {
    mode: live ? "live" : "stored",
    note_id: note.id,
    session_id: session.session.id,
    facts: facts.length,
  });
  return { noteId: note.id, sessionId: session.session.id, facts: facts.length, mode: live ? "live" : "stored" };
}

async function nursePersona(ctx) {
  const { data } = await ctx.supabase
    .from("profiles")
    .select("full_name")
    .eq("clinic_id", ctx.clinic.id)
    .eq("role", "nurse")
    .ilike("full_name", "%sadia%")
    .limit(1)
    .maybeSingle();
  return data?.full_name ? `Nurse ${data.full_name}` : "Nurse Sadia";
}

/**
 * Session B: a fresh session asks the recall question. Deterministic retrieved-memory
 * answer by default; the model is called only when `live` is true.
 * `asNurse` labels the session as the nurse hand-off persona (the signed-in user still runs it).
 */
export async function runSessionB(ctx, { asNurse = false, live = false, question = DEMO_QUESTION } = {}) {
  const patient = await demoPatient(ctx);
  if (!patient) return fail(409, "not_ready", "Reset the demo first to create the demo patient.");
  const sessionA = await latestSession(ctx, patient.id, "Session A");
  if (!sessionA) return fail(409, "not_ready", "Record Session A first.");
  if (!sessionA.ended_at) return fail(409, "session_open", "End Session A first so Session B starts with no shared chat context.");
  if (live && !aiConfigured()) return fail(503, "ai_not_configured", "Live AI is not configured on the server. Use the retrieved-memory mode.");

  const persona = asNurse ? await nursePersona(ctx) : ctx.profile.full_name || roleLabelOf(ctx.profile.role);
  const created = await createChatSession(ctx, patient, { title: `Session B · ${persona}`, session_label: "Session B" });
  if (created.error) return created;

  const asked = await askCopilot(
    ctx,
    patient,
    { sessionId: created.session.id, question },
    {
      answerer: live ? generateCopilotAnswer : deterministicAnswer,
      audit: (entry) => logAudit({ ...entry, metadata: { ...entry.metadata, demo: true, persona } }, ctx.supabase),
      aiReady: true,
    },
  );
  if (asked.error) return asked;

  await demoAudit(ctx, "demo.session_b", patient.id, `Demo Session B answered with ${asked.message.citations?.length ?? 0} citations (${live ? "live AI" : "retrieved-memory mode"})`, {
    mode: live ? "live" : "deterministic",
    persona,
    session_id: created.session.id,
    model_called: asked.model_called && live,
  });
  return {
    sessionId: created.session.id,
    persona,
    mode: live ? "live" : "deterministic",
    answer: asked.message.content,
    citations: asked.message.citations ?? [],
  };
}

function stepStates(done) {
  let current = done.findIndex((d) => !d);
  if (current === -1) current = done.length - 1;
  const labels = ["1. Demo Patient", "2. Session A: Record", "3. End Session", "4. Session B: Recall", "5. Results"];
  return labels.map((label, i) => ({
    label,
    n: i + 1,
    state: done[i] && i !== current ? "done" : i === current ? "current" : "todo",
  }));
}

/** Everything the /demo page needs, read with the caller's RLS client. No AI calls. */
export async function getDemoState(ctx) {
  const row = await findDemoPatientRow(ctx);
  const patient = row?.is_demo ? await getPatient(ctx, row.id) : null;
  const base = { patient, aiReady: aiConfigured(), question: DEMO_QUESTION, blocked: Boolean(row && !row.is_demo) };
  if (!patient) {
    return { ...base, steps: stepStates([false, false, false, false, false]), stage: "reset" };
  }

  const [{ data: lastReset }, note, sessionA, sessionB] = await Promise.all([
    ctx.supabase
      .from("audit_logs")
      .select("created_at")
      .eq("patient_id", patient.id)
      .eq("action", "demo.reset")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    latestDemoNote(ctx, patient.id),
    latestSession(ctx, patient.id, "Session A"),
    latestSession(ctx, patient.id, "Session B"),
  ]);

  let answer = null;
  if (sessionB) {
    const { data } = await ctx.supabase
      .from("chat_messages")
      .select("id, content, answer_parts, citations, model, created_at")
      .eq("session_id", sessionB.id)
      .eq("role", "assistant")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    answer = data;
  }

  const zone = tz(ctx);
  let memory = [];
  if (note) {
    const { data } = await ctx.supabase
      .from("memory_items")
      .select("id, cite_no, category, fact_text, verified, status, source_note_id")
      .eq("patient_id", patient.id)
      .eq("source_note_id", note.id)
      .order("cite_no");
    memory = (data ?? []).map((m) => ({
      id: m.id,
      cite: `M${m.cite_no}`,
      category: CATEGORY_LABELS[m.category] ?? "Other",
      tone: CATEGORY_TONES[m.category] ?? "neutral",
      text: m.fact_text,
      status: m.status,
      href: `/patients/${patient.id}/memory/${m.id}`,
    }));
  }

  let audit = [];
  const since = lastReset?.created_at;
  if (since) {
    const { data } = await ctx.supabase
      .from("audit_logs")
      .select("id, action, summary, created_at, actor:profiles(full_name)")
      .eq("patient_id", patient.id)
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(40);
    audit = (data ?? []).map((a) => ({
      id: a.id,
      action: a.action,
      summary: a.summary,
      actor: a.actor?.full_name ?? "Staff",
      time: formatDateTime(a.created_at, zone),
    }));
  }

  const done = [Boolean(since), note?.extraction_status === "approved", Boolean(sessionA?.ended_at), Boolean(answer), false];
  const stage = !since ? "reset" : !done[1] ? "session_a" : !done[2] ? "end" : !done[3] ? "session_b" : "results";
  if (stage === "results") done[4] = true;
  return {
    ...base,
    stage,
    steps: stepStates(done),
    note: note
      ? { id: note.id, href: `/patients/${patient.id}/notes/${note.id}`, stored: note.extraction_model === STORED_MODEL }
      : null,
    sessionA: sessionA
      ? { id: sessionA.id, ended: Boolean(sessionA.ended_at), by: sessionA.author?.full_name ?? "Staff", href: `/patients/${patient.id}/chat/${sessionA.id}` }
      : null,
    sessionB: sessionB
      ? { id: sessionB.id, title: sessionB.title, href: `/patients/${patient.id}/chat/${sessionB.id}` }
      : null,
    answer: answer
      ? {
          parts: answer.answer_parts ?? [answer.content],
          citations: answer.citations ?? [],
          live: Boolean(answer.model),
        }
      : null,
    memory,
    audit,
  };
}
