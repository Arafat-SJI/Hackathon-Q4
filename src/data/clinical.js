// Sample clinical content for the patient pages.
// Ayesha Rahman's content comes straight from the Stitch screens. The other
// three patients have short supplementary samples so every route can open.

// ---------------------------------------------------------------------------
// Patient overview (Stitch 10)
// ---------------------------------------------------------------------------
export const overviews = {
  "ayesha-rahman": {
    summary: [
      { label: "Allergies", tone: "text-cat-allergy-text", value: 1, note: "Penicillin (Verified)" },
      { label: "Current medications", tone: "text-cat-medication-text", value: 2, note: "Azithromycin, Lisinopril" },
      { label: "Active decisions", tone: "text-cat-decision-text", value: 4, note: "With documented reasons" },
      { label: "Open follow-ups", tone: "text-cat-followup-text", value: 1, note: "BP check in 2 weeks" },
    ],
    snapshot: [
      { category: "Allergy", tone: "allergy", text: "Allergic to Penicillin — rash in 2024" },
      { category: "Decision", tone: "decision", text: "Switched from Amoxicillin to Azithromycin due to penicillin allergy" },
      { category: "Reason", tone: "reason", text: "Prior allergic reaction (maculopapular rash) to beta-lactams" },
    ],
    decisions: [
      { date: "Dec 12, 2026", text: "Switched from Amoxicillin to Azithromycin 500mg daily", why: "Documented Penicillin allergy (rash in 2024)" },
      { date: "Nov 28, 2026", text: "Maintained Lisinopril 10mg daily without dose increase", why: "Home BP readings stable at 126/80 mmHg" },
    ],
    recentNotes: ["handoff-dec-15", "session-a"],
    questions: [{ q: "Why was Ayesha's antibiotic changed?", meta: "Session B · Today" }],
  },
  "rafiq-hasan": {
    summary: [
      { label: "Allergies", tone: "text-cat-allergy-text", value: 0, note: "None recorded" },
      { label: "Current medications", tone: "text-cat-medication-text", value: 2, note: "Metformin, Amlodipine" },
      { label: "Active decisions", tone: "text-cat-decision-text", value: 3, note: "With documented reasons" },
      { label: "Open follow-ups", tone: "text-cat-followup-text", value: 1, note: "Amlodipine titration check" },
    ],
    snapshot: [
      { category: "Medication", tone: "medication", text: "Amlodipine increased from 5mg to 10mg daily" },
      { category: "Medication", tone: "medication", text: "Metformin 500mg twice daily continued" },
      { category: "Follow-up", tone: "followup", text: "Amlodipine 10mg titration check on Dec 20 (Nurse Sadia)" },
    ],
    decisions: [
      { date: "Dec 14, 2026", text: "Increased Amlodipine from 5mg to 10mg daily", why: "Clinic readings remained above target at the 5mg dose" },
    ],
    recentNotes: ["rafiq-followup"],
    questions: [{ q: "When is Rafiq's next titration check?", meta: "Session A · Yesterday" }],
  },
  "nusrat-jahan": {
    summary: [
      { label: "Allergies", tone: "text-cat-allergy-text", value: 1, note: "Sulfa" },
      { label: "Current medications", tone: "text-cat-medication-text", value: 1, note: "1 medication" },
      { label: "Active decisions", tone: "text-cat-decision-text", value: 2, note: "With documented reasons" },
      { label: "Open follow-ups", tone: "text-cat-followup-text", value: 0, note: "None scheduled" },
    ],
    snapshot: [
      { category: "Allergy", tone: "allergy", text: "Sulfa allergy recorded at intake" },
      { category: "Decision", tone: "decision", text: "Sulfonamide antibiotics excluded from treatment options" },
    ],
    decisions: [
      { date: "Dec 12, 2026", text: "Avoided sulfonamide antibiotics", why: "Recorded Sulfa allergy" },
    ],
    recentNotes: ["nusrat-consult"],
    questions: [{ q: "Does Nusrat have any drug allergies?", meta: "Session A · 3d ago" }],
  },
  "imran-chowdhury": {
    summary: [
      { label: "Allergies", tone: "text-cat-allergy-text", value: 0, note: "None recorded" },
      { label: "Current medications", tone: "text-cat-medication-text", value: 3, note: "3 medications" },
      { label: "Active decisions", tone: "text-cat-decision-text", value: 2, note: "With documented reasons" },
      { label: "Open follow-ups", tone: "text-cat-followup-text", value: 1, note: "HbA1c review overdue" },
    ],
    snapshot: [
      { category: "Follow-up", tone: "followup", text: "Repeat HbA1c lab review (due Dec 10, 2026)" },
      { category: "Decision", tone: "decision", text: "Order repeat HbA1c before adjusting therapy" },
    ],
    decisions: [
      { date: "Dec 8, 2026", text: "Ordered repeat HbA1c before changing therapy", why: "Previous result was borderline" },
    ],
    recentNotes: ["imran-labs"],
    questions: [{ q: "What is outstanding for Imran?", meta: "Session A · 1w ago" }],
  },
};

// ---------------------------------------------------------------------------
// Visit notes (Stitch 12, 13, 14, 15)
// `segments` are plain strings or { mark: category, text } highlights.
// ---------------------------------------------------------------------------
export const notes = [
  {
    id: "session-a",
    patientId: "ayesha-rahman",
    title: "Session A — Respiratory Infection Consultation",
    type: "Consultation",
    typeTone: "info",
    status: "Extracted · 6 facts",
    statusTone: "success",
    detailStatus: "Extracted",
    when: "Dec 12, 2026 · 10:15 AM",
    byline: "Dr. Karim Ahmed (Doctor)",
    headerMeta: "Dec 12, 2026 · Dr. Karim Ahmed · Consultation",
    brief: "Switched antibiotic due to Penicillin allergy",
    preview:
      "Patient presented with persistent cough. Switched from Amoxicillin to Azithromycin due to documented Penicillin rash in 2024. Follow-up BP check in 2 weeks...",
    counts: [
      { label: "1 Allergy", tone: "allergy" },
      { label: "2 Decisions", tone: "decision" },
      { label: "1 Follow-up", tone: "followup" },
    ],
    segments: [
      "Ayesha Rahman presented with a 5-day productive cough and mild fever. On review of history, patient reports ",
      { mark: "allergy", text: "Penicillin allergy causing rash in 2024" },
      ". Therefore, ",
      { mark: "decision", text: "switched from Amoxicillin to Azithromycin 500mg daily" },
      " ",
      { mark: "reason", text: "due to prior allergic reaction to beta-lactams" },
      ". Continue Lisinopril 10mg daily for mild hypertension. ",
      { mark: "followup", text: "Review blood pressure in 2 weeks" },
      " assigned to ",
      { mark: "owner", text: "Nurse Sadia Islam" },
      ".",
    ],
    extracted: [
      { category: "Allergy", tone: "allergy", state: "Verified", stateTone: "text-success", text: "Allergic to Penicillin — rash in 2024" },
      { category: "Decision", tone: "decision", state: "Verified", stateTone: "text-success", text: "Switched from Amoxicillin to Azithromycin" },
      { category: "Follow-up", tone: "followup", state: "Needs review", stateTone: "text-warning", text: "Review blood pressure in 2 weeks (Nurse Sadia)" },
    ],
    extractedCount: 5,
    sourceText: [
      "Patient reports ",
      { mark: "allergy", text: "allergy to Penicillin (rash in 2024)" },
      ". Switched antibiotic from ",
      { mark: "decision", text: "Amoxicillin to Azithromycin" },
      ". ",
      { mark: "followup", text: "Review blood pressure in 2 weeks" },
      " with Nurse Sadia.",
    ],
    review: [
      {
        category: "Allergy",
        tone: "allergy",
        confidence: "High confidence · 98%",
        confidenceTone: "text-success",
        value: "Allergic to Penicillin — rash in 2024",
        conflict: {
          existing: "No known drug allergies",
          incoming: "Allergic to Penicillin — rash in 2024",
        },
      },
      {
        category: "Decision",
        tone: "decision",
        confidence: "High confidence · 95%",
        confidenceTone: "text-success",
        value: "Switched from Amoxicillin to Azithromycin due to penicillin allergy",
        approved: true,
      },
      {
        category: "Follow-up",
        tone: "followup",
        confidence: "Medium confidence · 84%",
        confidenceTone: "text-warning",
        value: "Review blood pressure in 2 weeks",
        meta: "Owner: Nurse Sadia Islam · Due: Dec 29, 2026",
      },
    ],
  },
  {
    id: "handoff-dec-15",
    patientId: "ayesha-rahman",
    title: "Morning Shift Handoff — BP Monitoring",
    type: "Handoff",
    typeTone: "owner",
    status: "Pending review · 2 facts",
    statusTone: "warning",
    detailStatus: "Pending review",
    when: "Dec 15, 2026 · 08:40 AM",
    byline: "Nurse Sadia Islam (Nurse)",
    headerMeta: "Dec 15, 2026 · Nurse Sadia Islam · Handoff",
    preview:
      "Vitals stable. Patient tolerated Azithromycin well without rash. Scheduled blood pressure re-check in 2 weeks...",
    brief: "Vitals stable, Azithromycin tolerated well",
    counts: [],
    segments: [
      "Vitals stable. Patient ",
      { mark: "medication", text: "tolerated Azithromycin well without rash" },
      ". ",
      { mark: "followup", text: "Scheduled blood pressure re-check in 2 weeks" },
      " with ",
      { mark: "owner", text: "Nurse Sadia Islam" },
      ".",
    ],
    extracted: [
      { category: "Medication", tone: "medication", state: "Needs review", stateTone: "text-warning", text: "Azithromycin tolerated without rash" },
      { category: "Follow-up", tone: "followup", state: "Needs review", stateTone: "text-warning", text: "BP re-check scheduled in 2 weeks (Nurse Sadia)" },
    ],
    extractedCount: 2,
    // Stitch screen 15 shows this text as the source of the pending review.
    sourceText: [
      "Patient reports ",
      { mark: "allergy", text: "allergy to Penicillin (rash in 2024)" },
      ". Switched antibiotic from ",
      { mark: "decision", text: "Amoxicillin to Azithromycin" },
      ". ",
      { mark: "followup", text: "Review blood pressure in 2 weeks" },
      " with Nurse Sadia.",
    ],
    review: [
      {
        category: "Allergy",
        tone: "allergy",
        confidence: "High confidence · 98%",
        confidenceTone: "text-success",
        value: "Allergic to Penicillin — rash in 2024",
        conflict: {
          existing: "No known drug allergies",
          incoming: "Allergic to Penicillin — rash in 2024",
        },
      },
      {
        category: "Decision",
        tone: "decision",
        confidence: "High confidence · 95%",
        confidenceTone: "text-success",
        value: "Switched from Amoxicillin to Azithromycin due to penicillin allergy",
        approved: true,
      },
      {
        category: "Follow-up",
        tone: "followup",
        confidence: "Medium confidence · 84%",
        confidenceTone: "text-warning",
        value: "Review blood pressure in 2 weeks",
        meta: "Owner: Nurse Sadia Islam · Due: Dec 29, 2026",
      },
    ],
  },
  // --- supplementary samples -------------------------------------------------
  {
    id: "rafiq-followup",
    patientId: "rafiq-hasan",
    title: "Follow-up Note — Amlodipine Dose Change",
    type: "Follow-up",
    typeTone: "info",
    status: "Pending review · 1 fact",
    statusTone: "warning",
    detailStatus: "Pending review",
    when: "Dec 14, 2026 · 11:05 AM",
    byline: "Dr. Karim Ahmed (Doctor)",
    headerMeta: "Dec 14, 2026 · Dr. Karim Ahmed · Follow-up",
    preview: "Clinic readings above target on 5mg. Amlodipine increased from 5mg to 10mg daily. Continue Metformin...",
    counts: [{ label: "1 Medication", tone: "medication" }],
    segments: [
      "Clinic readings above target on the current dose. ",
      { mark: "medication", text: "Amlodipine increased from 5mg to 10mg daily" },
      ". Continue Metformin 500mg twice daily. ",
      { mark: "followup", text: "Titration check on Dec 20" },
      " with ",
      { mark: "owner", text: "Nurse Sadia Islam" },
      ".",
    ],
    extracted: [
      { category: "Medication", tone: "medication", state: "Needs review", stateTone: "text-warning", text: "Amlodipine increased from 5mg to 10mg daily" },
    ],
    extractedCount: 1,
    sourceText: [
      { mark: "medication", text: "Amlodipine increased from 5mg to 10mg daily" },
      ". ",
      { mark: "followup", text: "Titration check on Dec 20" },
      " with Nurse Sadia.",
    ],
    review: [
      {
        category: "Medication",
        tone: "medication",
        confidence: "High confidence · 96%",
        confidenceTone: "text-success",
        value: "Amlodipine increased from 5mg to 10mg daily",
      },
    ],
  },
  {
    id: "nusrat-consult",
    patientId: "nusrat-jahan",
    title: "Consultation — Allergy Intake",
    type: "Consultation",
    typeTone: "info",
    status: "Extracted · 2 facts",
    statusTone: "success",
    detailStatus: "Extracted",
    when: "Dec 12, 2026 · 09:30 AM",
    byline: "Nurse Sadia Islam (Nurse)",
    headerMeta: "Dec 12, 2026 · Nurse Sadia Islam · Consultation",
    preview: "Intake review completed. Patient reports Sulfa allergy. Avoid sulfonamide antibiotics...",
    counts: [
      { label: "1 Allergy", tone: "allergy" },
      { label: "1 Decision", tone: "decision" },
    ],
    segments: [
      "Intake review completed. Patient reports ",
      { mark: "allergy", text: "allergy to Sulfa" },
      ". ",
      { mark: "decision", text: "Avoid sulfonamide antibiotics" },
      " ",
      { mark: "reason", text: "due to recorded allergy" },
      ".",
    ],
    extracted: [
      { category: "Allergy", tone: "allergy", state: "Verified", stateTone: "text-success", text: "Sulfa allergy" },
      { category: "Decision", tone: "decision", state: "Verified", stateTone: "text-success", text: "Avoid sulfonamide antibiotics" },
    ],
    extractedCount: 2,
    sourceText: [
      "Patient reports ",
      { mark: "allergy", text: "allergy to Sulfa" },
      ". ",
      { mark: "decision", text: "Avoid sulfonamide antibiotics" },
      ".",
    ],
    review: [
      {
        category: "Allergy",
        tone: "allergy",
        confidence: "High confidence · 97%",
        confidenceTone: "text-success",
        value: "Sulfa allergy",
      },
    ],
  },
  {
    id: "imran-labs",
    patientId: "imran-chowdhury",
    title: "HbA1c Follow-up Planning",
    type: "Follow-up",
    typeTone: "info",
    status: "Extracted · 2 facts",
    statusTone: "success",
    detailStatus: "Extracted",
    when: "Dec 8, 2026 · 02:20 PM",
    byline: "Dr. Karim Ahmed (Doctor)",
    headerMeta: "Dec 8, 2026 · Dr. Karim Ahmed · Follow-up",
    preview: "Previous HbA1c borderline. Order a repeat HbA1c before any therapy change. Review results by Dec 10...",
    counts: [
      { label: "1 Decision", tone: "decision" },
      { label: "1 Follow-up", tone: "followup" },
    ],
    segments: [
      "Previous HbA1c borderline. ",
      { mark: "decision", text: "Order a repeat HbA1c before any therapy change" },
      ". ",
      { mark: "followup", text: "Review results by Dec 10" },
      " (owner ",
      { mark: "owner", text: "Dr. Karim Ahmed" },
      ").",
    ],
    extracted: [
      { category: "Decision", tone: "decision", state: "Verified", stateTone: "text-success", text: "Repeat HbA1c before therapy change" },
      { category: "Follow-up", tone: "followup", state: "Needs review", stateTone: "text-warning", text: "Repeat HbA1c lab review (Dr. Karim)" },
    ],
    extractedCount: 2,
    sourceText: [
      { mark: "decision", text: "Order a repeat HbA1c before any therapy change" },
      ". ",
      { mark: "followup", text: "Review results by Dec 10" },
      ".",
    ],
    review: [
      {
        category: "Follow-up",
        tone: "followup",
        confidence: "Medium confidence · 88%",
        confidenceTone: "text-warning",
        value: "Repeat HbA1c lab review",
        meta: "Owner: Dr. Karim Ahmed · Due: Dec 10, 2026",
      },
    ],
  },
];

export const getNote = (patientId, noteId) =>
  notes.find((n) => n.patientId === patientId && n.id === noteId) ?? null;
export const notesFor = (patientId) => notes.filter((n) => n.patientId === patientId);

// ---------------------------------------------------------------------------
// Memory items (Stitch 16, 17)
// ---------------------------------------------------------------------------
export const memoryCounts = {
  "ayesha-rahman": [
    ["allergy", 1, "Allergy"],
    ["medication", 2, "Meds"],
    ["decision", 4, "Decisions"],
    ["reason", 2, "Reasons"],
    ["followup", 2, "Follow-up"],
    ["context", 1, "Context"],
  ],
  "rafiq-hasan": [
    ["allergy", 0, "Allergy"],
    ["medication", 2, "Meds"],
    ["decision", 3, "Decisions"],
    ["reason", 1, "Reasons"],
    ["followup", 1, "Follow-up"],
    ["context", 1, "Context"],
  ],
  "nusrat-jahan": [
    ["allergy", 1, "Allergy"],
    ["medication", 1, "Meds"],
    ["decision", 2, "Decisions"],
    ["reason", 1, "Reasons"],
    ["followup", 0, "Follow-up"],
    ["context", 1, "Context"],
  ],
  "imran-chowdhury": [
    ["allergy", 0, "Allergy"],
    ["medication", 3, "Meds"],
    ["decision", 2, "Decisions"],
    ["reason", 1, "Reasons"],
    ["followup", 1, "Follow-up"],
    ["context", 1, "Context"],
  ],
};

export const memoryItems = [
  {
    id: "penicillin-allergy",
    patientId: "ayesha-rahman",
    category: "Allergy",
    tone: "allergy",
    status: "Verified",
    statusTone: "success",
    confidence: "98% confidence",
    text: "Allergic to Penicillin — developed rash in 2024",
    title: "Allergic to Penicillin — rash in 2024",
    source: "Source: Consultation Note (Dec 12) · Verified by Dr. Karim",
    selected: true,
    quote: [
      "...patient reports ",
      { mark: "allergy", text: "Penicillin allergy causing generalized rash in 2024" },
      "; avoid beta-lactams...",
    ],
    detailQuote: [
      "...patient reports ",
      { mark: "allergy", text: "Penicillin allergy causing rash in 2024" },
      "; avoid beta-lactams...",
    ],
    from: "From: Session A Consultation Note · Dec 12, 2026 · Owner: Dr. Karim Ahmed",
    created: "Created: Dec 12, 2026 via AI Extraction",
    verifiedBy: "Verified by: Dr. Karim Ahmed",
    citedIn: "Cited in: 3 Copilot answers",
    usedIn: [
      { q: "Why was Ayesha's antibiotic changed?", meta: "Session B — Recall · Nurse Sadia · Today", sessionId: "session-b" },
    ],
    history: [
      { title: "Verified by Dr. Karim Ahmed", meta: "Dec 12, 2026 · 10:22 AM" },
      {
        title: "Edited from \"Penicillin allergy\" → \"Allergic to Penicillin — rash in 2024\"",
        meta: "Dec 12, 2026 · 10:21 AM · Reason: Added reaction detail",
      },
      { title: "Created by AI extraction", meta: "Dec 12, 2026 · 10:18 AM · 98% confidence" },
    ],
  },
  {
    id: "azithromycin-switch",
    patientId: "ayesha-rahman",
    category: "Decision",
    tone: "decision",
    status: "Verified",
    statusTone: "success",
    confidence: "95% confidence",
    text: "Switched from Amoxicillin to Azithromycin due to penicillin allergy",
    title: "Switched from Amoxicillin to Azithromycin",
    source: "Source: Session A Note (Dec 12) · Owner: Dr. Karim",
    quote: [
      "...",
      { mark: "decision", text: "switched antibiotic from Amoxicillin to Azithromycin" },
      " ",
      { mark: "reason", text: "due to prior allergic reaction" },
      "...",
    ],
    detailQuote: [
      "...",
      { mark: "decision", text: "switched antibiotic from Amoxicillin to Azithromycin" },
      "...",
    ],
    from: "From: Session A Consultation Note · Dec 12, 2026 · Owner: Dr. Karim Ahmed",
    created: "Created: Dec 12, 2026 via AI Extraction",
    verifiedBy: "Verified by: Dr. Karim Ahmed",
    citedIn: "Cited in: 2 Copilot answers",
    usedIn: [
      { q: "Why was Ayesha's antibiotic changed?", meta: "Session B — Recall · Nurse Sadia · Today", sessionId: "session-b" },
    ],
    history: [
      { title: "Verified by Dr. Karim Ahmed", meta: "Dec 12, 2026 · 10:23 AM" },
      { title: "Created by AI extraction", meta: "Dec 12, 2026 · 10:18 AM · 95% confidence" },
    ],
  },
  {
    id: "bp-review-followup",
    patientId: "ayesha-rahman",
    category: "Follow-up",
    tone: "followup",
    status: "Needs review",
    statusTone: "warning",
    confidence: "89% confidence",
    text: "Review blood pressure in 2 weeks",
    title: "Review blood pressure in 2 weeks",
    source: "Source: Session A Note (Dec 12) · Owner: Nurse Sadia",
    needsVerify: true,
    quote: ["...", { mark: "followup", text: "Review blood pressure in 2 weeks" }, " assigned to Nurse Sadia..."],
    detailQuote: ["...", { mark: "followup", text: "Review blood pressure in 2 weeks" }, " assigned to Nurse Sadia..."],
    from: "From: Session A Consultation Note · Dec 12, 2026 · Owner: Nurse Sadia Islam",
    created: "Created: Dec 12, 2026 via AI Extraction",
    verifiedBy: "Verified by: Pending",
    citedIn: "Cited in: 1 Copilot answer",
    usedIn: [
      { q: "Any pending follow-ups for Ayesha?", meta: "Session B — Recall · Nurse Sadia · Today", sessionId: "session-b" },
    ],
    history: [{ title: "Created by AI extraction", meta: "Dec 12, 2026 · 10:18 AM · 89% confidence" }],
  },
  // --- supplementary samples -------------------------------------------------
  {
    id: "amlodipine-increase",
    patientId: "rafiq-hasan",
    category: "Medication",
    tone: "medication",
    status: "Needs review",
    statusTone: "warning",
    confidence: "96% confidence",
    text: "Amlodipine increased from 5mg to 10mg daily",
    title: "Amlodipine increased from 5mg to 10mg daily",
    source: "Source: Follow-up Note (Dec 14) · Owner: Dr. Karim",
    needsVerify: true,
    selected: true,
    quote: ["...", { mark: "medication", text: "Amlodipine increased from 5mg to 10mg daily" }, "..."],
    detailQuote: ["...", { mark: "medication", text: "Amlodipine increased from 5mg to 10mg daily" }, "..."],
    from: "From: Follow-up Note · Dec 14, 2026 · Owner: Dr. Karim Ahmed",
    created: "Created: Dec 14, 2026 via AI Extraction",
    verifiedBy: "Verified by: Pending",
    citedIn: "Cited in: 1 Copilot answer",
    usedIn: [{ q: "When is Rafiq's next titration check?", meta: "Session A · Yesterday", sessionId: "session-a" }],
    history: [{ title: "Created by AI extraction", meta: "Dec 14, 2026 · 11:08 AM · 96% confidence" }],
  },
  {
    id: "sulfa-allergy",
    patientId: "nusrat-jahan",
    category: "Allergy",
    tone: "allergy",
    status: "Verified",
    statusTone: "success",
    confidence: "97% confidence",
    text: "Sulfa allergy",
    title: "Sulfa allergy",
    source: "Source: Consultation Note (Dec 12) · Verified by Nurse Sadia",
    selected: true,
    quote: ["Patient reports ", { mark: "allergy", text: "allergy to Sulfa" }, "."],
    detailQuote: ["Patient reports ", { mark: "allergy", text: "allergy to Sulfa" }, "."],
    from: "From: Consultation — Allergy Intake · Dec 12, 2026 · Owner: Nurse Sadia Islam",
    created: "Created: Dec 12, 2026 via AI Extraction",
    verifiedBy: "Verified by: Nurse Sadia Islam",
    citedIn: "Cited in: 1 Copilot answer",
    usedIn: [{ q: "Does Nusrat have any drug allergies?", meta: "Session A · 3d ago", sessionId: "session-a" }],
    history: [{ title: "Created by AI extraction", meta: "Dec 12, 2026 · 09:34 AM · 97% confidence" }],
  },
  {
    id: "hba1c-followup",
    patientId: "imran-chowdhury",
    category: "Follow-up",
    tone: "followup",
    status: "Needs review",
    statusTone: "warning",
    confidence: "88% confidence",
    text: "Repeat HbA1c lab review",
    title: "Repeat HbA1c lab review",
    source: "Source: Follow-up Note (Dec 8) · Owner: Dr. Karim",
    needsVerify: true,
    selected: true,
    quote: [{ mark: "followup", text: "Review results by Dec 10" }, "."],
    detailQuote: [{ mark: "followup", text: "Review results by Dec 10" }, "."],
    from: "From: HbA1c Follow-up Planning · Dec 8, 2026 · Owner: Dr. Karim Ahmed",
    created: "Created: Dec 8, 2026 via AI Extraction",
    verifiedBy: "Verified by: Pending",
    citedIn: "Cited in: 1 Copilot answer",
    usedIn: [{ q: "What is outstanding for Imran?", meta: "Session A · 1w ago", sessionId: "session-a" }],
    history: [{ title: "Created by AI extraction", meta: "Dec 8, 2026 · 02:24 PM · 88% confidence" }],
  },
];

export const getMemoryItem = (patientId, memoryId) =>
  memoryItems.find((m) => m.patientId === patientId && m.id === memoryId) ?? null;
export const memoryFor = (patientId) => memoryItems.filter((m) => m.patientId === patientId);

// ---------------------------------------------------------------------------
// Decision timeline (Stitch 18)
// ---------------------------------------------------------------------------
export const timelines = {
  "ayesha-rahman": [
    {
      title: "Dec 15, 2026 · Morning Shift Handoff",
      author: "Nurse Sadia Islam",
      entries: [
        { category: "Follow-up", tone: "followup", text: "Confirmed Azithromycin tolerance; BP re-check scheduled in 2 weeks." },
      ],
    },
    {
      title: "Dec 12, 2026 · Session A Consultation",
      author: "Dr. Karim Ahmed",
      entries: [
        {
          category: "Decision",
          tone: "decision",
          text: "Switched from Amoxicillin to Azithromycin 500mg",
          strong: true,
          why: "Prior allergic reaction (rash in 2024) to Penicillin",
        },
        { category: "Allergy", tone: "allergy", text: "Allergic to Penicillin — verified by Dr. Karim" },
      ],
    },
  ],
  "rafiq-hasan": [
    {
      title: "Dec 14, 2026 · Follow-up Note",
      author: "Dr. Karim Ahmed",
      entries: [
        {
          category: "Medication",
          tone: "medication",
          text: "Amlodipine increased from 5mg to 10mg daily",
          strong: true,
          why: "Clinic readings remained above target at the 5mg dose",
        },
        { category: "Follow-up", tone: "followup", text: "Titration check scheduled for Dec 20 (Nurse Sadia)." },
      ],
    },
  ],
  "nusrat-jahan": [
    {
      title: "Dec 12, 2026 · Consultation — Allergy Intake",
      author: "Nurse Sadia Islam",
      entries: [
        { category: "Allergy", tone: "allergy", text: "Sulfa allergy recorded at intake" },
        { category: "Decision", tone: "decision", text: "Avoid sulfonamide antibiotics", strong: true, why: "Recorded Sulfa allergy" },
      ],
    },
  ],
  "imran-chowdhury": [
    {
      title: "Dec 8, 2026 · HbA1c Follow-up Planning",
      author: "Dr. Karim Ahmed",
      entries: [
        {
          category: "Decision",
          tone: "decision",
          text: "Order a repeat HbA1c before any therapy change",
          strong: true,
          why: "Previous result was borderline",
        },
        { category: "Follow-up", tone: "followup", text: "Repeat HbA1c lab review due Dec 10." },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// Follow-ups (Stitch 21 per patient, 22 global)
// ---------------------------------------------------------------------------
export const followUpItems = [
  {
    id: "bp-check",
    patientId: "ayesha-rahman",
    title: "Review blood pressure in 2 weeks",
    due: "Dec 29",
    dueFull: "Dec 29, 2026",
    priority: "Medium priority",
    owner: "Nurse Sadia Islam",
    source: "Session A Consultation Note",
    status: "Due soon",
    statusTone: "warning",
  },
  {
    id: "amlodipine-titration",
    patientId: "rafiq-hasan",
    title: "Amlodipine 10mg titration check",
    due: "Dec 20",
    dueFull: "Dec 20, 2026",
    priority: "Medium priority",
    owner: "Nurse Sadia Islam",
    source: "Follow-up Note",
    status: "Scheduled",
    statusTone: "success",
  },
  {
    id: "hba1c-review",
    patientId: "imran-chowdhury",
    title: "Repeat HbA1c lab review",
    due: "Dec 10",
    dueFull: "Dec 10, 2026",
    priority: "High priority",
    priorityTone: "danger",
    owner: "Dr. Karim Ahmed",
    source: "HbA1c Follow-up Planning",
    status: "Overdue",
    statusTone: "danger",
    overdue: true,
  },
];
export const followUpsFor = (patientId) => followUpItems.filter((f) => f.patientId === patientId);

// ---------------------------------------------------------------------------
// Copilot chat (Stitch 19, 20)
// Answers are arrays of strings and { cite: "M1" } chips.
// ---------------------------------------------------------------------------
export const chats = {
  "ayesha-rahman": {
    sessions: [
      { id: "session-b", title: "Session B — Recall", meta: "Nurse Sadia · Today", active: true },
      { id: "session-a", title: "Session A — Record", meta: "Dr. Karim · Dec 12" },
    ],
    question: "Why was Ayesha's antibiotic changed?",
    answer: [
      "Ayesha's antibiotic was switched from Amoxicillin to Azithromycin ",
      { cite: "M1" },
      " because she has a verified Penicillin allergy that caused a rash in 2024 ",
      { cite: "M2" },
      ".",
    ],
    mobileAnswer: ["Switched from Amoxicillin to Azithromycin ", { cite: "M1" }, " due to Penicillin allergy (rash in 2024) ", { cite: "M2" }, "."],
    cited: 2,
    retrievedCount: 4,
    sources: [
      "[M1] Decision: Switched Amoxicillin → Azithromycin (Session A Note, Dec 12)",
      "[M2] Allergy: Penicillin — rash in 2024 (Verified by Dr. Karim)",
    ],
    retrieved: [
      { cite: "M1", category: "Decision", tone: "decision", text: "Switched from Amoxicillin to Azithromycin" },
      { cite: "M2", category: "Allergy", tone: "allergy", text: "Allergic to Penicillin — rash in 2024" },
      { cite: "M3", category: "Follow-up", tone: "followup", text: "Review BP in 2 weeks (Nurse Sadia)" },
    ],
    quick: ["Any allergies?", "Current medications?", "Pending follow-ups?"],
  },
  "rafiq-hasan": {
    sessions: [{ id: "session-a", title: "Session A — Recall", meta: "Nurse Sadia · Yesterday", active: true }],
    question: "When is Rafiq's next titration check?",
    answer: ["Rafiq's Amlodipine 10mg titration check is scheduled for Dec 20 ", { cite: "M1" }, " after the increase from 5mg ", { cite: "M2" }, "."],
    mobileAnswer: ["Titration check on Dec 20 ", { cite: "M1" }, " after Amlodipine increase ", { cite: "M2" }, "."],
    cited: 2,
    retrievedCount: 3,
    sources: [
      "[M1] Follow-up: Amlodipine 10mg titration check (Follow-up Note, Dec 14)",
      "[M2] Medication: Amlodipine increased from 5mg to 10mg daily (Follow-up Note, Dec 14)",
    ],
    retrieved: [
      { cite: "M1", category: "Follow-up", tone: "followup", text: "Titration check on Dec 20 (Nurse Sadia)" },
      { cite: "M2", category: "Medication", tone: "medication", text: "Amlodipine increased from 5mg to 10mg daily" },
    ],
    quick: ["Any allergies?", "Current medications?", "Pending follow-ups?"],
  },
  "nusrat-jahan": {
    sessions: [{ id: "session-a", title: "Session A — Recall", meta: "Nurse Sadia · 3d ago", active: true }],
    question: "Does Nusrat have any drug allergies?",
    answer: ["Yes — Nusrat has a recorded Sulfa allergy ", { cite: "M1" }, ", so sulfonamide antibiotics are being avoided ", { cite: "M2" }, "."],
    mobileAnswer: ["Sulfa allergy recorded ", { cite: "M1" }, "; sulfonamides avoided ", { cite: "M2" }, "."],
    cited: 2,
    retrievedCount: 3,
    sources: [
      "[M1] Allergy: Sulfa allergy (Consultation Note, Dec 12)",
      "[M2] Decision: Avoid sulfonamide antibiotics (Consultation Note, Dec 12)",
    ],
    retrieved: [
      { cite: "M1", category: "Allergy", tone: "allergy", text: "Sulfa allergy" },
      { cite: "M2", category: "Decision", tone: "decision", text: "Avoid sulfonamide antibiotics" },
    ],
    quick: ["Any allergies?", "Current medications?", "Pending follow-ups?"],
  },
  "imran-chowdhury": {
    sessions: [{ id: "session-a", title: "Session A — Recall", meta: "Dr. Karim · 1w ago", active: true }],
    question: "What is outstanding for Imran?",
    answer: ["Imran's repeat HbA1c lab review was due Dec 10 and is overdue ", { cite: "M1" }, "; therapy changes are on hold until it is back ", { cite: "M2" }, "."],
    mobileAnswer: ["HbA1c review overdue since Dec 10 ", { cite: "M1" }, "; therapy change on hold ", { cite: "M2" }, "."],
    cited: 2,
    retrievedCount: 3,
    sources: [
      "[M1] Follow-up: Repeat HbA1c lab review (HbA1c Follow-up Planning, Dec 8)",
      "[M2] Decision: Repeat HbA1c before therapy change (HbA1c Follow-up Planning, Dec 8)",
    ],
    retrieved: [
      { cite: "M1", category: "Follow-up", tone: "followup", text: "Repeat HbA1c lab review (overdue)" },
      { cite: "M2", category: "Decision", tone: "decision", text: "Repeat HbA1c before therapy change" },
    ],
    quick: ["Any allergies?", "Current medications?", "Pending follow-ups?"],
  },
};

// Saved session detail (Stitch 20). Session ids per patient.
export const chatSessions = {
  "ayesha-rahman": {
    "session-b": {
      title: "Session B — Recall (Saved)",
      meta: "Dec 15, 2026 · Nurse Sadia Islam · 2 answers · 4 memory citations",
      question: "Why was Ayesha's antibiotic changed?",
      answer: ["Dr. Karim switched Ayesha from Amoxicillin to Azithromycin ", { cite: "M1" }, " due to her verified Penicillin allergy (rash in 2024) ", { cite: "M2" }, "."],
      used: [
        { cite: "M1", category: "Decision", tone: "decision", text: "Switched Amoxicillin → Azithromycin" },
        { cite: "M2", category: "Allergy", tone: "allergy", text: "Penicillin — rash in 2024" },
      ],
    },
    "session-a": {
      title: "Session A — Record (Saved)",
      meta: "Dec 12, 2026 · Dr. Karim Ahmed · 1 answer · 2 memory citations",
      question: "Summarize today's visit for the record.",
      answer: ["Persistent cough treated by switching to Azithromycin ", { cite: "M1" }, " because of the documented Penicillin allergy ", { cite: "M2" }, "."],
      used: [
        { cite: "M1", category: "Decision", tone: "decision", text: "Switched Amoxicillin → Azithromycin" },
        { cite: "M2", category: "Allergy", tone: "allergy", text: "Penicillin — rash in 2024" },
      ],
    },
  },
};

export const getChatSession = (patientId, sessionId) => {
  const saved = chatSessions[patientId]?.[sessionId];
  if (saved) return saved;
  const chat = chats[patientId];
  const session = chat?.sessions.find((s) => s.id === sessionId);
  if (!chat || !session) return null;
  return {
    title: `${session.title} (Saved)`,
    meta: `${session.meta} · 1 answer · ${chat.cited} memory citations`,
    question: chat.question,
    answer: chat.answer,
    used: chat.retrieved.slice(0, chat.cited),
  };
};
