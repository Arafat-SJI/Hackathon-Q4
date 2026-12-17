// Seeds the demo clinic and demo staff (idempotent). Service role, server-side only.
//
// Usage:
//   node scripts/seed-demo.mjs                  clinic + staff + the four sample patients
//   node scripts/seed-demo.mjs --no-patients    clinic + staff only
//   node scripts/seed-demo.mjs --reset-passwords  re-set staff passwords to the current value
//   node scripts/seed-demo.mjs --reset-demo     put Ayesha Rahman back to the Session A/B pre-demo baseline
//
// Also seeds reviewed visit history, memory and follow-ups for the other sample
// patients (src/lib/seed/demo-history.mjs), once per note title, plus the extra
// clinics, staff, patients and saved copilot sessions in src/lib/seed/demo-extra.mjs.
//
// Staff password: DEMO_STAFF_PASSWORD in .env, or --password <value>.
// It is never hard-coded, logged or printed. New staff accounts need it; existing
// accounts keep their password unless --reset-passwords is passed.
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { loadEnv, requireEnv } from "./lib/env.mjs";
import { normalizeExtraction, truncateNote } from "../src/lib/ai/extraction-core.mjs";
import { DEMO_BASELINE_MEMORY, DEMO_PATIENT_CODE } from "../src/lib/seed/demo-session.mjs";
import { DEMO_HISTORY } from "../src/lib/seed/demo-history.mjs";
import { DEMO_CHATS, EXTRA_CLINICS, EXTRA_HISTORY, EXTRA_PATIENTS, EXTRA_STAFF } from "../src/lib/seed/demo-extra.mjs";
import { baselineMemoryFor, buildSamplePatientRows } from "../src/lib/seed/sample-patients.mjs";

loadEnv();

const argv = process.argv.slice(2);
const withPatients = !argv.includes("--no-patients");
const resetDemo = argv.includes("--reset-demo");
const resetPasswords = argv.includes("--reset-passwords");
const passwordFlag = argv.indexOf("--password");
const password = passwordFlag !== -1 ? argv[passwordFlag + 1] : process.env.DEMO_STAFF_PASSWORD;

const supabase = createClient(
  requireEnv("NEXT_PUBLIC_SUPABASE_URL"),
  requireEnv("SUPABASE_SERVICE_ROLE_KEY"),
  { auth: { autoRefreshToken: false, persistSession: false } },
);

const CLINIC = {
  name: "Dhanmondi Community Clinic",
  slug: "dhanmondi-community-clinic",
  timezone: "Asia/Dhaka",
  settings: { require_review: true, show_allergy_banner: true, include_forgotten_in_audit: true },
  is_demo: true,
};

const STAFF = [
  {
    key: "doctor",
    email: "karim.ahmed@dhakaclinic.org",
    full_name: "Dr. Karim Ahmed",
    role: "doctor",
    title: "Consultant Physician",
    avatar_url: "/images/avatar-dr-karim.jpg",
  },
  {
    key: "nurse",
    email: "sadia.islam@dhakaclinic.org",
    full_name: "Sadia Islam",
    role: "nurse",
    title: "Registered Nurse",
    avatar_url: null,
  },
  {
    key: "admin",
    email: "tanvir@dhakaclinic.org",
    full_name: "Tanvir Ahmed",
    role: "admin",
    title: "Clinic Administrator",
    avatar_url: null,
  },
  ...EXTRA_STAFF.map((person) => ({ ...person, avatar_url: null })),
];

function fail(message) {
  console.error(message);
  process.exit(1);
}

async function ensureClinic(spec = CLINIC) {
  const { data: existing, error } = await supabase
    .from("clinics")
    .select("id")
    .eq("is_demo", true)
    .eq("name", spec.name)
    .maybeSingle();
  if (error) fail(`Could not look up the demo clinic: ${error.message}`);
  if (existing) return { id: existing.id, created: false };

  const { data, error: insertError } = await supabase.from("clinics").insert(spec).select("id").single();
  if (insertError) fail(`Could not create the demo clinic: ${insertError.message}`);
  return { id: data.id, created: true };
}

async function saveProfile(userId, person, clinicId) {
  const { error } = await supabase.from("profiles").upsert(
    {
      id: userId,
      email: person.email,
      full_name: person.full_name,
      role: person.role,
      title: person.title ?? null,
      avatar_url: person.avatar_url ?? null,
      clinic_id: clinicId,
      is_active: true,
      onboarded_at: new Date().toISOString(),
    },
    { onConflict: "id" },
  );
  if (error) fail(`Could not save the profile for ${person.email}: ${error.message}`);
}

async function audit(rows) {
  if (!rows.length) return;
  const { error } = await supabase.from("audit_logs").insert(rows);
  if (error) fail(`Could not seed audit rows: ${error.message}`);
}

/** Saved copilot sessions whose answers cite the note's stored memory (no model call). */
async function seedChats(clinicId, patientIds, staffIds) {
  let sessions = 0;
  let messages = 0;
  for (const chat of DEMO_CHATS) {
    const patientId = patientIds.get(chat.patient_code);
    if (!patientId) continue;
    const title = chat.question;
    const { data: existing } = await supabase
      .from("chat_sessions")
      .select("id")
      .eq("patient_id", patientId)
      .eq("title", title)
      .limit(1);
    if (existing?.length) continue;

    const { data: note } = await supabase
      .from("visit_notes")
      .select("id")
      .eq("patient_id", patientId)
      .eq("title", chat.note_title)
      .limit(1)
      .maybeSingle();
    if (!note) continue;
    const { data: memory } = await supabase
      .from("memory_items")
      .select("id, cite_no, category, fact_text, source_note_id")
      .eq("source_note_id", note.id)
      .eq("status", "active")
      .order("cite_no");
    const rank = { decision: 0, reason: 1, allergy: 2, medication: 3, follow_up: 4, context: 5 };
    const cited = [...(memory ?? [])].sort((a, b) => (rank[a.category] ?? 9) - (rank[b.category] ?? 9)).slice(0, 2);
    if (!cited.length) continue;

    const author = staffIds[chat.author] ?? staffIds.doctor;
    const at = new Date(Date.now() - chat.days_ago * 86400000);
    const iso = (offsetMs = 0) => new Date(at.getTime() + offsetMs).toISOString();
    const { data: session, error: sessionError } = await supabase
      .from("chat_sessions")
      .insert({
        clinic_id: clinicId,
        patient_id: patientId,
        title,
        created_by: author,
        is_demo: true,
        ended_at: iso(5 * 60000),
        created_at: iso(),
        updated_at: iso(5 * 60000),
      })
      .select("id")
      .single();
    if (sessionError) fail(`Could not seed a chat session: ${sessionError.message}`);

    const parts = [];
    cited.forEach((m, i) => {
      parts.push(`${i ? " " : ""}${m.fact_text}`, { cite: `M${m.cite_no}`, memory_id: m.id }, ".");
    });
    const content = parts.map((p) => (typeof p === "string" ? p : `[${p.cite}]`)).join("");
    const citations = cited.map((m) => ({
      cite: `M${m.cite_no}`,
      memory_id: m.id,
      category: m.category,
      text: m.fact_text,
      source_note_id: m.source_note_id,
    }));
    const { data: answer, error: messageError } = await supabase
      .from("chat_messages")
      .insert([
        { clinic_id: clinicId, session_id: session.id, role: "user", content: chat.question, citations: [], created_by: author, created_at: iso(1000) },
        {
          clinic_id: clinicId,
          session_id: session.id,
          role: "assistant",
          content,
          answer_parts: parts,
          citations,
          retrieved_memory_ids: (memory ?? []).map((m) => m.id),
          retrieved_count: (memory ?? []).length,
          model: null,
          created_by: author,
          created_at: iso(2000),
        },
      ])
      .select("id, role");
    if (messageError) fail(`Could not seed chat messages: ${messageError.message}`);
    const answerId = answer.find((m) => m.role === "assistant").id;

    await audit([
      ...citations.map((c) => ({
        clinic_id: clinicId,
        actor_id: author,
        patient_id: patientId,
        memory_id: c.memory_id,
        note_id: c.source_note_id,
        entity_type: "chat",
        entity_id: answerId,
        action: "memory.cited",
        summary: `Cited [${c.cite}] in a copilot answer to "${chat.question}"`,
        metadata: { session_id: session.id },
        created_at: iso(2000),
      })),
      {
        clinic_id: clinicId,
        actor_id: author,
        patient_id: patientId,
        entity_type: "chat",
        entity_id: answerId,
        action: "chat.answered",
        summary: `Copilot answered "${chat.question}" (${citations.length} citations, ${(memory ?? []).length} retrieved)`,
        metadata: { session_id: session.id, model: null, retrieved: (memory ?? []).length, cited: citations.map((c) => c.cite) },
        created_at: iso(2000),
      },
    ]);
    sessions += 1;
    messages += 2;
  }
  return { sessions, messages };
}

async function findUserIdByEmail(email) {
  for (let page = 1; page <= 20; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error) fail(`Could not list users: ${error.message}`);
    const match = data.users.find((user) => user.email?.toLowerCase() === email.toLowerCase());
    if (match) return match.id;
    if (data.users.length < 200) return null;
  }
  return null;
}

async function ensureStaff(person) {
  let userId = await findUserIdByEmail(person.email);
  let created = false;

  if (!userId) {
    if (!password) {
      fail(
        "A new demo account needs a password. Set DEMO_STAFF_PASSWORD in .env (or pass --password). It is never printed.",
      );
    }
    const { data, error } = await supabase.auth.admin.createUser({
      email: person.email,
      password,
      email_confirm: true,
      user_metadata: { full_name: person.full_name, role: person.role },
    });
    if (error) fail(`Could not create ${person.email}: ${error.message}`);
    userId = data.user.id;
    created = true;
  } else if (resetPasswords) {
    if (!password) fail("--reset-passwords needs DEMO_STAFF_PASSWORD or --password.");
    const { error } = await supabase.auth.admin.updateUserById(userId, { password, email_confirm: true });
    if (error) fail(`Could not reset the password for ${person.email}: ${error.message}`);
  }

  return { userId, created };
}

const dayOffset = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

/** Reviewed notes + memory + follow-ups for the other sample patients (skips notes that already exist). */
async function seedHistory(clinicId, patientRows, staffIds) {
  const counts = { notes: 0, memory: 0, followUps: 0 };
  const auditRows = [];
  const byCode = new Map(patientRows.map((p) => [p.patient_code, p.id]));
  for (const entry of [...DEMO_HISTORY, ...EXTRA_HISTORY]) {
    const patientId = byCode.get(entry.patient_code);
    if (!patientId) continue;
    const { data: existing } = await supabase
      .from("visit_notes")
      .select("id")
      .eq("patient_id", patientId)
      .eq("title", entry.title)
      .limit(1);
    if (existing?.length) continue;

    const author = staffIds[entry.author] ?? staffIds.doctor;
    const visitAt = new Date(Date.now() - entry.days_ago * 86400000).toISOString();
    const raw = { facts: entry.facts.map((f) => ({ ...f, source_quote: f.quote, confidence: 0.95 })) };
    const { facts, dropped } = normalizeExtraction(raw, entry.text);
    const { data: note, error: noteError } = await supabase
      .from("visit_notes")
      .insert({
        clinic_id: clinicId,
        patient_id: patientId,
        author_id: author,
        title: entry.title,
        note_type: entry.note_type,
        visit_at: visitAt,
        raw_text: entry.text,
        extraction_status: "approved",
        extraction_model: "seed",
        extracted_json: {
          version: 1,
          text_hash: createHash("sha256").update(truncateNote(entry.text)).digest("hex"),
          model: "seed",
          facts,
          conflicts: facts.map(() => null),
          dropped,
          extracted_at: visitAt,
          review: { decisions: facts.map((f) => ({ index: f.index, action: "approve", resolution: null })), reviewed_at: visitAt },
        },
        extracted_at: visitAt,
        reviewed_at: visitAt,
        reviewed_by: author,
        is_demo: true,
      })
      .select("id")
      .single();
    if (noteError) fail(`Could not seed a note for ${entry.patient_code}: ${noteError.message}`);
    counts.notes += 1;

    for (const [i, fact] of facts.entries()) {
      const spec = entry.facts[i];
      const { data: memory, error: memoryError } = await supabase
        .from("memory_items")
        .insert({
          clinic_id: clinicId,
          patient_id: patientId,
          category: fact.category,
          title: fact.title,
          fact_text: fact.fact_text,
          details: { quote_verified: fact.quote_verified },
          status: "active",
          verified: true,
          verified_by: author,
          verified_at: visitAt,
          confidence: fact.confidence,
          source_note_id: note.id,
          source_quote: fact.quote_verified ? fact.source_quote : null,
          created_by: author,
          is_demo: true,
        })
        .select("id, fact_text")
        .single();
      if (memoryError) fail(`Could not seed memory for ${entry.patient_code}: ${memoryError.message}`);
      counts.memory += 1;
      await supabase.from("memory_revisions").insert({
        clinic_id: clinicId,
        memory_id: memory.id,
        actor_id: author,
        change_type: "approved",
        new_text: memory.fact_text,
        reason: "Demo history",
      });

      if (spec.follow_up) {
        const ownerId = staffIds[spec.follow_up.owner] ?? null;
        const done = Boolean(spec.follow_up.completed);
        const { error: followUpError } = await supabase.from("follow_ups").insert({
          clinic_id: clinicId,
          patient_id: patientId,
          memory_id: memory.id,
          source_note_id: note.id,
          description: fact.fact_text,
          owner_id: ownerId,
          due_date: dayOffset(spec.follow_up.due),
          priority: spec.follow_up.priority ?? "normal",
          status: done ? "completed" : "open",
          completed_at: done ? new Date().toISOString() : null,
          completed_by: done ? ownerId : null,
          created_by: author,
          is_demo: true,
        });
        if (followUpError) fail(`Could not seed a follow-up for ${entry.patient_code}: ${followUpError.message}`);
        counts.followUps += 1;
        auditRows.push({
          clinic_id: clinicId,
          actor_id: author,
          patient_id: patientId,
          memory_id: memory.id,
          note_id: note.id,
          entity_type: "follow_up",
          action: done ? "follow_up.completed" : "follow_up.created",
          summary: `${done ? "Completed follow-up" : "Follow-up"}: ${fact.fact_text}`,
          created_at: visitAt,
        });
      }
    }

    const base = { clinic_id: clinicId, actor_id: author, patient_id: patientId, note_id: note.id, entity_type: "note", entity_id: note.id };
    await audit([
      { ...base, action: "note.created", summary: `Added note "${entry.title}"`, created_at: visitAt },
      { ...base, action: "note.approved", summary: `Reviewed note "${entry.title}": ${facts.length} saved`, created_at: visitAt },
      ...auditRows.splice(0),
    ]);
  }
  return counts;
}

const clinic = await ensureClinic();
console.log(`${clinic.created ? "created" : "exists "}  clinic  ${CLINIC.name}`);

const ids = {};
for (const person of STAFF) {
  const { userId, created } = await ensureStaff(person);
  ids[person.key] = userId;

  await saveProfile(userId, person, clinic.id);
  console.log(`${created ? "created" : "exists "}  ${person.role.padEnd(6)} ${person.email}`);
}

for (const spec of EXTRA_CLINICS) {
  const other = await ensureClinic({
    name: spec.name,
    slug: spec.slug,
    timezone: "Asia/Dhaka",
    settings: CLINIC.settings,
    is_demo: true,
  });
  const admin = { ...spec.admin, role: "admin", title: "Clinic Administrator" };
  const { userId } = await ensureStaff(admin);
  await saveProfile(userId, admin, other.id);
  console.log(`${other.created ? "created" : "exists "}  clinic  ${spec.name} (admin ${admin.email})`);
}

if (withPatients) {
  const extraRows = EXTRA_PATIENTS.map(({ owner, ...patient }) => ({
    ...patient,
    clinic_id: clinic.id,
    primary_doctor_id: ids[owner] ?? ids.doctor,
    created_by: ids[owner] ?? ids.doctor,
    is_demo: true,
  }));
  const rows = [
    ...buildSamplePatientRows({
      clinicId: clinic.id,
      createdBy: ids.doctor,
      doctorId: ids.doctor,
      nurseId: ids.nurse,
    }),
    ...extraRows,
  ];
  const { error } = await supabase
    .from("patients")
    .upsert(rows, { onConflict: "clinic_id,patient_code", ignoreDuplicates: true });
  if (error) fail(`Could not seed patients: ${error.message}`);
  console.log(`ok       ${rows.length} sample patients`);
  await audit(
    (
      await supabase
        .from("patients")
        .select("id, full_name, created_by, audit:audit_logs(count)")
        .eq("clinic_id", clinic.id)
        .in("patient_code", rows.map((row) => row.patient_code))
    ).data
      ?.filter((p) => !p.audit?.[0]?.count)
      .map((p) => ({
        clinic_id: clinic.id,
        actor_id: p.created_by,
        patient_id: p.id,
        entity_type: "patient",
        entity_id: p.id,
        action: "patient.created",
        summary: `Added patient ${p.full_name}`,
      })) ?? [],
  );

  // Baseline memory (allergies / medications), added only where missing so reruns never duplicate.
  const { data: patientRows, error: lookupError } = await supabase
    .from("patients")
    .select("id, patient_code")
    .eq("clinic_id", clinic.id)
    .in("patient_code", rows.map((row) => row.patient_code));
  if (lookupError) fail(`Could not look up the sample patients: ${lookupError.message}`);

  const ayesha = patientRows.find((p) => p.patient_code === DEMO_PATIENT_CODE);
  if (ayesha && resetDemo) {
    for (const table of ["chat_sessions", "follow_ups", "memory_items", "visit_notes"]) {
      const { error: deleteError } = await supabase
        .from(table)
        .delete()
        .eq("clinic_id", clinic.id)
        .eq("patient_id", ayesha.id)
        .eq("is_demo", true);
      if (deleteError) fail(`Could not reset demo ${table}: ${deleteError.message}`);
    }
    console.log("ok       Ayesha Rahman reset to the pre-demo baseline");
  }

  let memoryAdded = 0;
  for (const patient of patientRows) {
    let wanted = baselineMemoryFor(patient.patient_code);
    if (patient.patient_code === DEMO_PATIENT_CODE) {
      const { count } = await supabase
        .from("memory_items")
        .select("id", { count: "exact", head: true })
        .eq("patient_id", patient.id);
      // A fresh Ayesha gets the Session A/B pre-demo baseline; an existing one is left alone.
      wanted = count ? [] : DEMO_BASELINE_MEMORY;
    }
    if (!wanted.length) continue;

    const { data: existing, error: existingError } = await supabase
      .from("memory_items")
      .select("category, title")
      .eq("patient_id", patient.id);
    if (existingError) fail(`Could not read memory for ${patient.patient_code}: ${existingError.message}`);
    const have = new Set(existing.map((item) => `${item.category}:${item.title}`));

    for (const item of wanted.filter((w) => !have.has(`${w.category}:${w.title}`))) {
      const now = new Date().toISOString();
      const { data: created, error: insertError } = await supabase
        .from("memory_items")
        .insert({
          ...item,
          clinic_id: clinic.id,
          patient_id: patient.id,
          status: "active",
          verified: true,
          verified_by: ids.doctor,
          verified_at: now,
          confidence: 1,
          created_by: ids.doctor,
          is_demo: true,
        })
        .select("id, fact_text")
        .single();
      if (insertError) fail(`Could not seed memory for ${patient.patient_code}: ${insertError.message}`);

      const { error: revisionError } = await supabase.from("memory_revisions").insert({
        clinic_id: clinic.id,
        memory_id: created.id,
        actor_id: ids.doctor,
        change_type: "created",
        new_text: created.fact_text,
        reason: "Demo baseline",
      });
      if (revisionError) fail(`Could not seed a memory revision: ${revisionError.message}`);
      memoryAdded += 1;
    }
  }
  console.log(`ok       ${memoryAdded} baseline memory items added`);

  const history = await seedHistory(clinic.id, patientRows, ids);
  console.log(`ok       ${history.notes} reviewed notes, ${history.memory} memory items, ${history.followUps} follow-ups added`);

  const chats = await seedChats(clinic.id, new Map(patientRows.map((p) => [p.patient_code, p.id])), ids);
  console.log(`ok       ${chats.sessions} copilot sessions, ${chats.messages} chat messages added`);
} else {
  console.log("skipped  patients (--no-patients)");
}

console.log("Seed complete. Passwords were not printed.");
