import "server-only";
import { logAudit } from "@/lib/audit";
import {
  DEFAULT_TZ,
  ageFromDob,
  avatarToneFor,
  daysBetween,
  formatDob,
  formatShortDate,
  initialsOf,
  isoDateInZone,
  relativeDay,
  roleLabelOf,
} from "@/lib/db/format";
import { SAMPLE_CODE_BY_SLUG, sampleKeyFor } from "@/lib/db/sample-bridge";
import { UUID_RE } from "@/lib/db/validation";

export const PAGE_SIZE = 25;

const SEX_LABELS = { F: "Female", M: "Male", Other: "Other" };

/**
 * patient_summaries row -> view-model with the SAME field names the existing
 * components read from src/data/patients.js.
 */
export function toPatientViewModel(row, { timeZone = DEFAULT_TZ, now = new Date() } = {}) {
  const allergies = row.allergy_names ?? [];
  const meds = row.medication_names ?? [];
  const today = isoDateInZone(now, timeZone);

  let nextFollowUp = "—";
  let nextFollowUpTone = "default";
  if (row.next_follow_up_due) {
    const due = String(row.next_follow_up_due).slice(0, 10);
    if (daysBetween(due, today) > 0) {
      nextFollowUp = `Overdue (${formatShortDate(due)})`;
      nextFollowUpTone = "danger";
    } else {
      nextFollowUp = formatShortDate(due);
    }
  }

  const emergencyParts = [row.emergency_contact_name, row.emergency_contact_relation && `(${row.emergency_contact_relation})`]
    .filter(Boolean)
    .join(" ");
  const emergencyFull = [emergencyParts, row.emergency_contact_phone].filter(Boolean).join(" · ");
  const age = ageFromDob(row.dob, timeZone, now);

  return {
    id: row.id,
    code: row.patient_code,
    name: row.full_name,
    initials: initialsOf(row.full_name),
    avatar: row.avatar_url ?? null,
    avatarTone: row.avatar_url ? null : avatarToneFor(row.patient_code),
    age: age ?? "—",
    sex: row.sex ?? "—",
    sexLabel: SEX_LABELS[row.sex] ?? "Not specified",
    allergies,
    allergiesVerified: Boolean(row.allergies_verified),
    allergyBanner: allergies.length
      ? `Allergy: ${allergies.join(", ")} — ${row.allergies_verified ? "verified" : "recorded"}`
      : null,
    meds: String(row.medication_count ?? 0),
    medsSummary: meds.length ? meds.join(", ") : "None recorded",
    medsCount: row.medication_count ?? 0,
    memoryCount: row.memory_count ?? 0,
    reviewCount: row.review_count ?? 0,
    followUpCount: row.follow_up_count ?? 0,
    nextFollowUp,
    nextFollowUpTone,
    lastVisit: row.last_visit_at ? relativeDay(row.last_visit_at, timeZone, now) : "No visits yet",
    dob: formatDob(row.dob),
    dobIso: row.dob ?? "",
    emergencyFull: emergencyFull || "—",
    phone: row.phone || "—",
    emergency: emergencyParts || "—",
    doctor: row.primary_doctor_name ?? "Unassigned",
    // Raw values for forms
    email: row.email ?? "",
    address: row.address ?? "",
    phoneRaw: row.phone ?? "",
    emergencyName: row.emergency_contact_name ?? "",
    emergencyRelation: row.emergency_contact_relation ?? "",
    emergencyPhone: row.emergency_contact_phone ?? "",
    primaryDoctorId: row.primary_doctor_id ?? "",
    archived: Boolean(row.archived_at),
    isDemo: Boolean(row.is_demo),
    // Slug of the static sample content (later phases) or null.
    sampleKey: sampleKeyFor(row),
    createdAt: row.created_at,
  };
}

const tz = (ctx) => ctx.clinic?.timezone || DEFAULT_TZ;

/** Escape a user string for use inside a PostgREST ilike pattern. */
function likeTerm(query) {
  return String(query)
    .replace(/[\\%_]/g, (c) => `\\${c}`)
    .replace(/[,()*"']/g, " ")
    .trim();
}

/**
 * Clinic patients with counts. Filters: "allergies" | "review" | "overdue"
 * (combined with AND). Archived patients are hidden.
 */
export async function listPatients(ctx, { query = "", filters = [], page = 1, pageSize = PAGE_SIZE } = {}) {
  const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
  let request = ctx.supabase
    .from("patient_summaries")
    .select("*", { count: "exact" })
    .eq("clinic_id", ctx.clinic.id)
    .is("archived_at", null);

  const term = likeTerm(query);
  if (term) {
    const pattern = `%${term}%`;
    request = request.or(`full_name.ilike.${pattern},patient_code.ilike.${pattern},phone.ilike.${pattern}`);
  }
  if (filters.includes("allergies")) request = request.gt("allergy_count", 0);
  if (filters.includes("review")) request = request.gt("review_count", 0);
  if (filters.includes("overdue")) request = request.gt("overdue_follow_up_count", 0);

  const from = (safePage - 1) * pageSize;
  const { data, count, error } = await request
    .order("full_name", { ascending: true })
    .range(from, from + pageSize - 1);
  if (error) throw new Error(`Could not load patients: ${error.message}`);

  const now = new Date();
  return {
    patients: (data ?? []).map((row) => toPatientViewModel(row, { timeZone: tz(ctx), now })),
    total: count ?? 0,
    page: safePage,
    pageSize,
  };
}

/**
 * Loads one patient. `param` may be a UUID or (for the seeded demo patients)
 * the legacy slug used by the static later-phase pages. Returns null when the
 * patient does not exist or belongs to another clinic (RLS).
 */
export async function getPatient(ctx, param) {
  if (!param) return null;
  let request = ctx.supabase.from("patient_summaries").select("*").eq("clinic_id", ctx.clinic.id);

  if (UUID_RE.test(param)) {
    request = request.eq("id", param);
  } else if (SAMPLE_CODE_BY_SLUG[param]) {
    request = request.eq("patient_code", SAMPLE_CODE_BY_SLUG[param]).eq("is_demo", true);
  } else {
    return null;
  }

  const { data, error } = await request.limit(1).maybeSingle();
  if (error) throw new Error(`Could not load the patient: ${error.message}`);
  return data ? toPatientViewModel(data, { timeZone: tz(ctx) }) : null;
}

/** Next free patient code (P-0001 ...), for display and as the insert default. */
export async function nextPatientCode(ctx) {
  const { data, error } = await ctx.supabase.rpc("next_patient_code");
  if (error || !data) return "P-0001";
  return data;
}

/** Staff that can own patients: id, name, role label. */
export async function listOwners(ctx) {
  const { data } = await ctx.supabase
    .from("profiles")
    .select("id, full_name, role, is_active")
    .eq("clinic_id", ctx.clinic.id)
    .eq("is_active", true)
    .in("role", ["doctor", "nurse", "admin"])
    .order("full_name");
  return (data ?? []).map((p) => ({ id: p.id, name: p.full_name || "Unnamed", role: roleLabelOf(p.role) }));
}

async function assertOwnerInClinic(ctx, ownerId) {
  if (!ownerId) return true;
  const { data } = await ctx.supabase
    .from("profiles")
    .select("id")
    .eq("id", ownerId)
    .eq("clinic_id", ctx.clinic.id)
    .maybeSingle();
  return Boolean(data);
}

/**
 * Creates a patient with an automatic code (P-0001 ...). Known allergies,
 * medications and intake notes become initial (verified, active) memory items.
 * Returns { patient } or { error: { code, message, fields? } }.
 */
export async function createPatient(ctx, value) {
  const { allergies = [], medications = [], notes = null, ...fields } = value;

  const ownerId = fields.primary_doctor_id ?? (ctx.profile.role === "doctor" ? ctx.user.id : null);
  if (!(await assertOwnerInClinic(ctx, ownerId))) {
    return { error: { code: "invalid_input", message: "Choose a staff member from your clinic.", fields: { primary_doctor_id: "Choose a staff member from your clinic." } } };
  }

  let created = null;
  for (let attempt = 0; attempt < 5 && !created; attempt += 1) {
    const code = await nextPatientCode(ctx);
    const { data, error } = await ctx.supabase
      .from("patients")
      .insert({
        ...fields,
        primary_doctor_id: ownerId,
        clinic_id: ctx.clinic.id,
        patient_code: code,
        created_by: ctx.user.id,
        is_demo: false,
      })
      .select("id, patient_code")
      .single();
    if (!error) created = data;
    else if (error.code !== "23505") {
      return { error: { code: "create_failed", message: "Could not save the patient. Please try again." } };
    }
  }
  if (!created) {
    return { error: { code: "code_conflict", message: "Could not assign a patient ID. Please try again." } };
  }

  // Initial memory from "known basics".
  const now = new Date().toISOString();
  const memoryRows = [
    ...allergies.map((name) => ({ category: "allergy", title: name, fact_text: `Allergic to ${name}`, details: { drug: name } })),
    ...medications.map((name) => ({ category: "medication", title: name, fact_text: `Currently taking ${name}`, details: { drug: name } })),
    ...(notes ? [{ category: "context", title: "Intake notes", fact_text: notes, details: {} }] : []),
  ].map((row) => ({
    ...row,
    clinic_id: ctx.clinic.id,
    patient_id: created.id,
    status: "active",
    verified: true,
    verified_by: ctx.user.id,
    verified_at: now,
    confidence: 1,
    created_by: ctx.user.id,
  }));

  let memoryCreated = 0;
  if (memoryRows.length) {
    const { data: items, error } = await ctx.supabase.from("memory_items").insert(memoryRows).select("id, fact_text");
    if (error) {
      console.error(`[patients] initial memory not saved: ${error.message}`);
    } else {
      memoryCreated = items.length;
      await ctx.supabase.from("memory_revisions").insert(
        items.map((item) => ({
          clinic_id: ctx.clinic.id,
          memory_id: item.id,
          actor_id: ctx.user.id,
          change_type: "created",
          new_text: item.fact_text,
          reason: "Entered when the patient was created",
        })),
      );
    }
  }

  await logAudit(
    {
      clinicId: ctx.clinic.id,
      actorId: ctx.user.id,
      patientId: created.id,
      entityType: "patient",
      entityId: created.id,
      action: "patient.created",
      summary: `Created patient ${fields.full_name} (${created.patient_code})`,
      after: { patient_code: created.patient_code, full_name: fields.full_name, initial_memory_items: memoryCreated },
    },
    ctx.supabase,
  );

  const patient = await getPatient(ctx, created.id);
  return { patient };
}

const EDITABLE = [
  "full_name",
  "dob",
  "sex",
  "phone",
  "email",
  "address",
  "emergency_contact_name",
  "emergency_contact_relation",
  "emergency_contact_phone",
  "primary_doctor_id",
];

/** Partial update. Returns { patient } | { error }. Writes an audit row with before/after of changed fields. */
export async function updatePatient(ctx, id, value) {
  const { data: before, error: loadError } = await ctx.supabase
    .from("patients")
    .select("*")
    .eq("id", id)
    .eq("clinic_id", ctx.clinic.id)
    .maybeSingle();
  if (loadError) return { error: { code: "load_failed", message: "Could not load the patient." } };
  if (!before) return { error: { code: "not_found", message: "Patient not found." }, status: 404 };

  const changes = {};
  for (const key of EDITABLE) {
    if (key in value && (value[key] ?? null) !== (before[key] ?? null)) changes[key] = value[key] ?? null;
  }

  if ("primary_doctor_id" in changes && !(await assertOwnerInClinic(ctx, changes.primary_doctor_id))) {
    return { error: { code: "invalid_input", message: "Choose a staff member from your clinic.", fields: { primary_doctor_id: "Choose a staff member from your clinic." } } };
  }

  if (Object.keys(changes).length) {
    const { error } = await ctx.supabase
      .from("patients")
      .update(changes)
      .eq("id", id)
      .eq("clinic_id", ctx.clinic.id);
    if (error) return { error: { code: "update_failed", message: "Could not save changes. Please try again." } };

    const prior = Object.fromEntries(Object.keys(changes).map((k) => [k, before[k] ?? null]));
    await logAudit(
      {
        clinicId: ctx.clinic.id,
        actorId: ctx.user.id,
        patientId: id,
        entityType: "patient",
        entityId: id,
        action: "patient.updated",
        summary: `Updated ${Object.keys(changes).join(", ")} for ${changes.full_name ?? before.full_name} (${before.patient_code})`,
        before: prior,
        after: changes,
      },
      ctx.supabase,
    );
  }

  return { patient: await getPatient(ctx, id), changed: Object.keys(changes) };
}

/** Archive / restore (soft). Returns { patient } | { error }. */
export async function setPatientArchived(ctx, id, archived) {
  const { data: before } = await ctx.supabase
    .from("patients")
    .select("id, patient_code, full_name, archived_at")
    .eq("id", id)
    .eq("clinic_id", ctx.clinic.id)
    .maybeSingle();
  if (!before) return { error: { code: "not_found", message: "Patient not found." }, status: 404 };

  if (Boolean(before.archived_at) !== archived) {
    const archivedAt = archived ? new Date().toISOString() : null;
    const { error } = await ctx.supabase
      .from("patients")
      .update({ archived_at: archivedAt })
      .eq("id", id)
      .eq("clinic_id", ctx.clinic.id);
    if (error) return { error: { code: "update_failed", message: "Could not update the patient. Please try again." } };

    await logAudit(
      {
        clinicId: ctx.clinic.id,
        actorId: ctx.user.id,
        patientId: id,
        entityType: "patient",
        entityId: id,
        action: archived ? "patient.archived" : "patient.restored",
        summary: `${archived ? "Archived" : "Restored"} patient ${before.full_name} (${before.patient_code})`,
        before: { archived_at: before.archived_at },
        after: { archived_at: archivedAt },
      },
      ctx.supabase,
    );
  }
  return { patient: await getPatient(ctx, id) };
}

/** Most recently created/updated patients (dashboard + quick links). */
export async function listRecentPatients(ctx, limit = 5) {
  const { data, error } = await ctx.supabase
    .from("patient_summaries")
    .select("*")
    .eq("clinic_id", ctx.clinic.id)
    .is("archived_at", null)
    .order("updated_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Could not load recent patients: ${error.message}`);
  return (data ?? []).map((row) => toPatientViewModel(row, { timeZone: tz(ctx) }));
}

/**
 * Light lookup used by the top bar so breadcrumbs/titles show real patient names.
 * Keyed by UUID and by the sample slug (for legacy links).
 */
export async function listPatientChrome(ctx) {
  const { data } = await ctx.supabase
    .from("patient_summaries")
    .select("id, patient_code, full_name, avatar_url, allergy_names, is_demo")
    .eq("clinic_id", ctx.clinic.id)
    .order("full_name")
    .limit(500);

  const map = {};
  for (const row of data ?? []) {
    const entry = {
      id: row.id,
      code: row.patient_code,
      name: row.full_name,
      initials: initialsOf(row.full_name),
      avatar: row.avatar_url ?? null,
      avatarTone: row.avatar_url ? null : avatarToneFor(row.patient_code),
      allergies: row.allergy_names ?? [],
      sampleKey: sampleKeyFor(row),
    };
    map[row.id] = entry;
    if (entry.sampleKey) map[entry.sampleKey] = entry;
  }
  return map;
}

/**
 * Overview tab data in the shape PatientOverview renders: summary cards,
 * memory snapshot, decisions, recent notes and recent copilot questions.
 * (Notes/questions stay empty until later phases create them.)
 */
export async function getPatientOverview(ctx, patient) {
  const zone = tz(ctx);
  const [memory, notes, questions] = await Promise.all([
    ctx.supabase
      .from("memory_items")
      .select("id, category, title, fact_text, details, verified, created_at")
      .eq("patient_id", patient.id)
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(40),
    ctx.supabase
      .from("visit_notes")
      .select("id, title, note_type, extraction_status, visit_at, raw_text, author:profiles!visit_notes_author_id_fkey(full_name, role)")
      .eq("patient_id", patient.id)
      .order("visit_at", { ascending: false })
      .limit(3),
    ctx.supabase
      .from("chat_messages")
      .select("content, created_at, chat_sessions!inner(patient_id, session_label)")
      .eq("role", "user")
      .eq("chat_sessions.patient_id", patient.id)
      .order("created_at", { ascending: false })
      .limit(3),
  ]);

  const items = memory.data ?? [];
  const decisions = items.filter((m) => m.category === "decision");
  const catTone = { allergy: "allergy", medication: "medication", decision: "decision", reason: "reason", follow_up: "followup", context: "context", owner: "owner" };
  const catLabel = { allergy: "Allergy", medication: "Medication", decision: "Decision", reason: "Reason", follow_up: "Follow-up", context: "Context", owner: "Owner", preference: "Preference", other: "Other" };

  const noteStatus = {
    draft: ["Draft", "neutral"],
    extracting: ["Extracting", "info"],
    pending_review: ["Pending review", "warning"],
    approved: ["Approved", "success"],
    rejected: ["Rejected", "danger"],
    failed: ["Extraction failed", "danger"],
  };

  return {
    summary: [
      {
        label: "Allergies",
        tone: "text-cat-allergy-text",
        value: patient.allergies.length,
        note: patient.allergies.length ? patient.allergies.join(", ") : "None recorded",
      },
      {
        label: "Current medications",
        tone: "text-cat-medication-text",
        value: patient.medsCount,
        note: patient.medsSummary,
      },
      {
        label: "Active decisions",
        tone: "text-cat-decision-text",
        value: decisions.length,
        note: decisions.length ? "With documented reasons" : "None recorded yet",
      },
      {
        label: "Open follow-ups",
        tone: "text-cat-followup-text",
        value: patient.followUpCount,
        note: patient.followUpCount ? patient.nextFollowUp : "None scheduled",
      },
    ],
    snapshot: items.slice(0, 3).map((m) => ({
      id: m.id,
      category: catLabel[m.category] ?? "Other",
      tone: catTone[m.category] ?? "neutral",
      text: m.fact_text,
      verified: m.verified,
    })),
    decisions: decisions.slice(0, 3).map((m) => ({
      id: m.id,
      date: formatShortDate(isoDateInZone(new Date(m.created_at), zone), true),
      text: m.fact_text,
      why: m.details?.reason ?? "Reason not recorded",
    })),
    notes: (notes.data ?? []).map((n) => {
      const [label, tone] = noteStatus[n.extraction_status] ?? ["Draft", "neutral"];
      return {
        id: n.id,
        title: n.title || "Visit note",
        statusTone: tone,
        detailStatus: label,
        when: relativeDay(n.visit_at, zone),
        byline: n.author?.full_name ?? "Unknown author",
        brief: String(n.raw_text ?? "").slice(0, 90),
      };
    }),
    questions: (questions.data ?? []).map((q) => ({
      q: q.content,
      meta: `${q.chat_sessions?.session_label ?? "Copilot"} · ${relativeDay(q.created_at, zone)}`,
    })),
  };
}
