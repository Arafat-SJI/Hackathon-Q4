// Reviewed visit history for the other sample patients, so search, follow-ups,
// timelines and the audit log have real data. Seeded by scripts/seed-demo.mjs.
// `owner` is "doctor" | "nurse"; `due` is days from today (negative = overdue).

export const DEMO_HISTORY = [
  {
    patient_code: "P-0013",
    title: "Diabetes review",
    note_type: "follow_up",
    days_ago: 21,
    author: "doctor",
    text:
      "HbA1c 8.2% today, above target. Increased Metformin to 1000mg twice daily because HbA1c remains above target. " +
      "Started Amlodipine 5mg daily for BP 150/95. Dr. Karim to recheck HbA1c in 3 months.",
    facts: [
      { category: "decision", title: "Metformin dose increase", fact_text: "Increased Metformin to 1000mg twice daily", quote: "Increased Metformin to 1000mg twice daily" },
      { category: "reason", title: "Why Metformin was increased", fact_text: "HbA1c 8.2%, above target", quote: "HbA1c remains above target" },
      { category: "decision", title: "Amlodipine started", fact_text: "Started Amlodipine 5mg daily for BP 150/95", quote: "Started Amlodipine 5mg daily for BP 150/95" },
      {
        category: "follow_up",
        title: "HbA1c recheck",
        fact_text: "Recheck HbA1c in 3 months",
        quote: "recheck HbA1c in 3 months",
        follow_up: { owner: "doctor", due: 69, priority: "normal" },
      },
    ],
  },
  {
    patient_code: "P-0014",
    title: "Asthma follow-up",
    note_type: "follow_up",
    days_ago: 9,
    author: "nurse",
    text:
      "Sulfa allergy confirmed, hives in 2022. Wheeze improved. Continue Salbutamol inhaler as needed. " +
      "Nurse Sadia to check inhaler technique next week. Call patient with spirometry results.",
    facts: [
      { category: "context", title: "Sulfa reaction", fact_text: "Sulfa allergy confirmed — hives in 2022", quote: "Sulfa allergy confirmed, hives in 2022" },
      { category: "medication", title: "Salbutamol", fact_text: "Salbutamol inhaler as needed", quote: "Continue Salbutamol inhaler as needed" },
      {
        category: "follow_up",
        title: "Inhaler technique",
        fact_text: "Check inhaler technique next week",
        quote: "check inhaler technique next week",
        follow_up: { owner: "nurse", due: 0, priority: "normal" },
      },
      {
        category: "follow_up",
        title: "Spirometry results call",
        fact_text: "Call patient with spirometry results",
        quote: "Call patient with spirometry results",
        follow_up: { owner: "nurse", due: -2, priority: "high" },
      },
    ],
  },
  {
    patient_code: "P-0015",
    title: "Back pain consultation",
    note_type: "consultation",
    days_ago: 12,
    author: "doctor",
    text:
      "Lower back pain after lifting, no red flags. Avoid NSAIDs due to history of gastritis. " +
      "Prescribed Paracetamol 1g up to three times daily. Physiotherapy referral sent; review progress in 2 weeks.",
    facts: [
      { category: "decision", title: "Avoid NSAIDs", fact_text: "Avoid NSAIDs for back pain", quote: "Avoid NSAIDs" },
      { category: "reason", title: "Why NSAIDs are avoided", fact_text: "History of gastritis", quote: "due to history of gastritis" },
      { category: "medication", title: "Paracetamol", fact_text: "Paracetamol 1g up to three times daily", quote: "Paracetamol 1g up to three times daily" },
      {
        category: "follow_up",
        title: "Physiotherapy review",
        fact_text: "Review physiotherapy progress in 2 weeks",
        quote: "review progress in 2 weeks",
        follow_up: { owner: "doctor", due: 2, priority: "normal" },
      },
      {
        category: "follow_up",
        title: "Referral sent",
        fact_text: "Send physiotherapy referral",
        quote: "Physiotherapy referral sent",
        follow_up: { owner: "nurse", due: -10, priority: "low", completed: true },
      },
    ],
  },
];
