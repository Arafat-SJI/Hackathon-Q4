// Sample content for the clinic-wide pages (follow-ups, search, audit, demo,
// architecture, settings). Names and values come from the Stitch screens.

// --- Follow-ups (Stitch 22) -------------------------------------------------
export const followUpKpis = [
  { label: "Due today", value: 2, tone: "text-light-on-surface-subtle", valueTone: "text-light-on-surface" },
  { label: "Due this week", value: 7, tone: "text-light-on-surface-subtle", valueTone: "text-light-on-surface" },
  { label: "Overdue", value: 1, tone: "text-danger", valueTone: "text-danger" },
  { label: "Completed this week", value: 11, tone: "text-success", valueTone: "text-success" },
];

export const clinicFollowUps = [
  {
    id: "f1",
    patient: "Ayesha Rahman",
    patientId: "ayesha-rahman",
    title: "Review blood pressure in 2 weeks",
    due: "Dec 29, 2026",
    owner: "Nurse Sadia Islam",
    status: "Due soon",
    statusTone: "warning",
  },
  {
    id: "f2",
    patient: "Imran Chowdhury",
    patientId: "imran-chowdhury",
    title: "Repeat HbA1c lab review",
    due: "Dec 10, 2026",
    dueDanger: true,
    owner: "Dr. Karim Ahmed",
    status: "Overdue",
    statusTone: "danger",
  },
];

export const staffAvatars = {
  "Nurse Sadia Islam": "/images/avatar-nurse-sadia.jpg",
  "Dr. Karim Ahmed": "/images/avatar-dr-karim.jpg",
};

// --- Search (Stitch 23) -----------------------------------------------------
export const searchSummary = {
  count: "2 matching memory items across 1 patient",
  recent: ["Metformin", "Penicillin", "BP check"],
};

export const searchResults = [
  {
    patientId: "ayesha-rahman",
    items: [
      {
        category: "Allergy",
        tone: "allergy",
        parts: ["Allergic to ", { hit: "Penicillin" }, " — rash in 2024"],
        source: "Source: Session A Consultation Note (Dec 12)",
      },
      {
        category: "Decision",
        tone: "decision",
        parts: ["Switched from Amoxicillin to Azithromycin due to ", { hit: "penicillin allergy" }],
        source: "Source: Session A Consultation Note (Dec 12)",
      },
    ],
  },
];

// --- Audit log (Stitch 24) --------------------------------------------------
export const auditFilters = [
  { label: "Patient", options: ["All patients", "Ayesha Rahman", "Rafiq Hasan", "Nusrat Jahan", "Imran Chowdhury"] },
  { label: "Staff member", options: ["All staff", "Dr. Karim Ahmed", "Nurse Sadia Islam", "Admin Tanvir Rahman"] },
  {
    label: "Action type",
    options: ["All actions", "Created", "Extracted", "Approved", "Edited", "Verified", "Forgotten", "Restored", "Cited in answer"],
  },
  { label: "Date range", options: ["Last 7 days", "Last 30 days", "All time"] },
];

export const auditRows = [
  {
    id: "a1",
    time: "Dec 15, 10:18",
    staff: "Nurse Sadia Islam (Nurse)",
    patient: "Ayesha Rahman",
    action: "Cited in answer",
    actionClass: "bg-ai-surface text-on-ai-surface",
    details: "Copilot cited [M1] & [M2] in Session B",
  },
  {
    id: "a2",
    time: "Dec 12, 10:22",
    staff: "Dr. Karim Ahmed (Doctor)",
    patient: "Ayesha Rahman",
    action: "Verified",
    actionClass: "bg-success-container text-on-success-container",
    details: "Verified Allergy: Penicillin — rash in 2024",
  },
  {
    id: "a3",
    time: "Dec 11, 16:05",
    staff: "Admin Tanvir Rahman (Admin)",
    patient: "Rafiq Hasan",
    action: "Edited",
    actionClass: "bg-warning-container text-on-warning-container",
    details: "Edited: 'Amoxicillin 500mg' → 'Amoxicillin 250mg'",
  },
];

// --- Demo walkthrough (Stitch 25) -------------------------------------------
export const demoSteps = [
  { label: "1. Demo Patient", state: "done" },
  { label: "2. Session A: Record", state: "done" },
  { label: "3. End Session", state: "done" },
  { label: "4. Session B: Recall", state: "current", n: 4 },
  { label: "5. Results", state: "todo", n: 5 },
];

export const demoSessionA = {
  facts: "7 structured facts saved to Supabase",
  items: [
    { category: "Allergy", tone: "allergy", text: "Penicillin — rash in 2024" },
    { category: "Decision", tone: "decision", text: "Switched Amoxicillin → Azithromycin" },
    { category: "Follow-up", tone: "followup", text: "BP check in 2 weeks (Nurse Sadia)" },
  ],
};

// --- Architecture (Stitch 26) -----------------------------------------------
export const loopSteps = [
  { step: "1. Staff Input", title: "Doctor / Nurse Question", note: "Next.js web app + Supabase Auth", tone: "plain" },
  { step: "2. Retrieve Memory", title: "Supabase Postgres", note: "Fetches verified patient facts first", tone: "primary" },
  { step: "3. Build Context", title: "Structured Prompt", note: "Injects [M1], [M2] memory IDs", tone: "ai" },
  { step: "4. Cited Answer", title: "AI Copilot Response", note: "Returns answer with clickable citations", tone: "ai" },
];

export const dataModel = [
  ["patients", "id, clinic_id, full_name, dob, sex, patient_code, primary_doctor_id"],
  ["visit_notes", "id, patient_id, author_id, note_type, raw_text, extraction_status"],
  ["memory_items", "id, patient_id, category, fact_text, status, confidence, source_note_id"],
  ["memory_revisions", "id, memory_id, actor_id, change_type, previous_text, new_text, reason, created_at"],
  ["chat_sessions", "id, patient_id, title, created_by, session_label, ended_at, created_at"],
  ["chat_messages", "id, session_id, role, content, citations, retrieved_memory_ids, retrieved_count, created_at"],
  ["follow_ups", "id, patient_id, owner_id, description, due_date, priority, status, source_note_id"],
  ["audit_logs", "id, actor_id, patient_id, memory_id, action, before_json, after_json"],
];

// --- Settings (Stitch 27, 28) -----------------------------------------------
export const settingsNav = [
  { label: "Profile", href: "/settings/profile" },
  { label: "Clinic & Staff", href: "/settings/clinic" },
  { label: "Account & Data", href: "/settings/clinic#account" },
];

export const staff = [
  { id: "s1", name: "Dr. Karim Ahmed", email: "karim.ahmed@dhakaclinic.org", role: "Doctor", status: "Active" },
  { id: "s2", name: "Nurse Sadia Islam", email: "sadia.islam@dhakaclinic.org", role: "Nurse", status: "Active" },
  { id: "s3", name: "Admin Tanvir Rahman", email: "tanvir@dhakaclinic.org", role: "Clinic Admin", status: "Active" },
];
