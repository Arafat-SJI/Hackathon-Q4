// Sample data for the Dashboard (Stitch screen 07).

export const dashboardMeta = {
  greeting: "Good afternoon, Dr. Karim",
  date: "Tuesday, December 15, 2026",
  awaiting: 4,
};

export const primaryKpis = [
  { label: "Total patients", icon: "users", iconTone: "text-primary", value: 42, note: "+3 added this week", noteTone: "text-success" },
  { label: "Memory items stored", icon: "brain", iconTone: "text-primary", value: 186, note: "Across 7 clinical categories", noteTone: "text-light-on-surface-subtle" },
  { label: "Items needing review", icon: "clock", iconTone: "text-warning", value: 4, valueTone: "text-warning", note: "Extracted from recent notes", noteTone: "text-light-on-surface-subtle" },
  { label: "Follow-ups due this week", icon: "calendar-clock", iconTone: "text-accent", value: 7, note: "1 overdue", noteTone: "text-danger" },
];

export const reviewItems = [
  {
    id: "r1",
    patient: "Ayesha Rahman",
    patientId: "ayesha-rahman",
    category: "Follow-up",
    tone: "followup",
    text: "Review blood pressure in 2 weeks (Owner: Nurse Sadia)",
    source: "Source: Consultation Note · Today, 10:15 AM",
  },
  {
    id: "r2",
    patient: "Rafiq Hasan",
    patientId: "rafiq-hasan",
    category: "Medication",
    tone: "medication",
    text: "Amlodipine increased from 5mg to 10mg daily",
    source: "Source: Follow-up Note · Yesterday",
  },
];

export const upcomingFollowUps = [
  {
    id: "f1",
    patient: "Ayesha Rahman",
    reason: "Review blood pressure & Azithromycin tolerance",
    due: "Dec 29, 2026",
    owner: "Nurse Sadia Islam",
    status: "Due soon",
    statusTone: "warning",
  },
  {
    id: "f2",
    patient: "Imran Chowdhury",
    reason: "Repeat HbA1c lab review",
    due: "Dec 10, 2026",
    dueOverdue: true,
    owner: "Dr. Karim Ahmed",
    status: "Overdue",
    statusTone: "danger",
  },
  {
    id: "f3",
    patient: "Rafiq Hasan",
    reason: "Amlodipine 10mg titration check",
    due: "Dec 20, 2026",
    owner: "Nurse Sadia Islam",
    status: "Scheduled",
    statusTone: "success",
  },
];

export const recentActivity = [
  {
    id: "a1",
    icon: "file-plus-2",
    iconTone: "bg-primary-light text-on-primary-light",
    text: ["Nurse Sadia added a visit note for ", { strong: "Ayesha Rahman" }],
    time: "18 minutes ago",
  },
  {
    id: "a2",
    icon: "shield-check",
    iconTone: "bg-success-container text-on-success-container",
    text: ["Dr. Karim verified allergy: ", { strong: "Penicillin", className: "text-danger" }],
    time: "1 hour ago",
  },
  {
    id: "a3",
    ai: true,
    icon: "sparkles",
    iconTone: "bg-light-surface text-accent",
    text: ["Copilot answered with ", { strong: "3 memory citations" }],
    time: "2 hours ago · Session B",
  },
];

// patient id -> table row details (Recent patients)
export const recentPatientRows = [
  { id: "ayesha-rahman", lastVisit: "Today", memory: "12 items", followUp: "1 due", followUpTone: "warning" },
  { id: "rafiq-hasan", lastVisit: "Yesterday", memory: "18 items", followUp: "On track", followUpTone: "success" },
  { id: "nusrat-jahan", lastVisit: "3d ago", memory: "9 items", followUp: "None", followUpTone: "neutral" },
];

// 14-day memory chart; each bar is two stacked segments (top, bottom).
export const memoryBars = [
  { label: "D1", top: ["h-4", "bg-cat-allergy"], bottom: ["h-6", "bg-cat-decision"] },
  { label: "D3", top: ["h-6", "bg-cat-medication"], bottom: ["h-10", "bg-cat-decision"] },
  { label: "D5", top: ["h-5", "bg-cat-followup"], bottom: ["h-8", "bg-cat-decision"] },
  { label: "D7", top: ["h-8", "bg-cat-medication"], bottom: ["h-12", "bg-cat-decision"] },
  { label: "D9", top: ["h-4", "bg-cat-allergy"], bottom: ["h-9", "bg-cat-reason"] },
  { label: "D11", top: ["h-6", "bg-cat-followup"], bottom: ["h-14", "bg-cat-decision"] },
  { label: "Today", top: ["h-8", "bg-cat-allergy"], bottom: ["h-16", "bg-cat-decision"] },
];

export const qualityKpis = [
  { label: "Notes added this week", value: "19", icon: "file-text", iconBox: "bg-primary-light text-on-primary-light" },
  { label: "AI answers with citations", value: "100%", icon: "sparkles", ai: true },
  { label: "Memory items verified", value: "94%", valueTone: "text-success", icon: "shield-check", iconBox: "bg-success-container text-on-success-container" },
];
