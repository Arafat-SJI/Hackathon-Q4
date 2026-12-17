// Interactive demo (Session A -> Session B) fixtures for Ayesha Rahman (P-0012).
// Plain .mjs so the seed script, the demo API and zero-token tests share one copy.
// The stored extraction is what /api/demo/session-a uses unless live AI is requested.

export const DEMO_PATIENT_CODE = "P-0012";
export const DEMO_NOTE_TITLE = "Session A · Consultation";
export const DEMO_QUESTION = "Why was Ayesha's antibiotic changed?";

// Pre-demo baseline: what the clinic knew about Ayesha before Session A.
export const DEMO_BASELINE_MEMORY = [
  {
    category: "medication",
    title: "Lisinopril",
    fact_text: "Currently taking Lisinopril for hypertension",
    details: { drug: "Lisinopril" },
  },
  {
    category: "context",
    title: "Hypertension",
    fact_text: "Known hypertension since 2021, managed in primary care",
    details: {},
  },
];

export const DEMO_NOTE_TEXT =
  "Consultation for acute sinusitis, day 6, with facial pain and purulent discharge. " +
  "Patient reports Penicillin allergy causing rash in 2024. " +
  "Switched antibiotic from Amoxicillin to Azithromycin 500mg daily for 5 days due to prior allergic reaction to beta-lactams. " +
  "Continue Lisinopril 10mg daily; BP today 142/90. " +
  "Nurse Sadia to review blood pressure in 2 weeks.";

const fact = (category, title, fact_text, source_quote, confidence, extra = {}) => ({
  category,
  title,
  fact_text,
  source_quote,
  confidence,
  owner_name: null,
  due_in_days: null,
  due_date: null,
  ...extra,
});

// Same shape the model returns (ModelExtractionResult); every quote is verbatim in DEMO_NOTE_TEXT.
export const DEMO_STORED_EXTRACTION = {
  facts: [
    fact("allergy", "Penicillin", "Allergic to Penicillin — rash in 2024", "Penicillin allergy causing rash in 2024", 0.98),
    fact(
      "decision",
      "Antibiotic switch",
      "Switched antibiotic from Amoxicillin to Azithromycin 500mg daily for 5 days",
      "Switched antibiotic from Amoxicillin to Azithromycin 500mg daily for 5 days",
      0.96,
    ),
    fact("reason", "Why the antibiotic changed", "Prior allergic reaction to beta-lactams (Penicillin rash)", "due to prior allergic reaction to beta-lactams", 0.93),
    fact("medication", "Azithromycin", "Azithromycin 500mg daily for 5 days", "Azithromycin 500mg daily for 5 days", 0.95),
    fact("medication", "Lisinopril", "Continue Lisinopril 10mg daily", "Continue Lisinopril 10mg daily", 0.94),
    fact("context", "Acute sinusitis", "Acute sinusitis, day 6, with facial pain and purulent discharge", "acute sinusitis, day 6", 0.9),
    fact("follow_up", "BP review", "Review blood pressure in 2 weeks", "review blood pressure in 2 weeks", 0.88, {
      owner_name: "Nurse Sadia",
      due_in_days: 14,
    }),
  ],
};

const cite = (m) => `[M${m.cite_no}]`;
const sentence = (s) => {
  const t = String(s ?? "").trim().replace(/[.\s]+$/, "");
  return t ? `${t.charAt(0).toUpperCase()}${t.slice(1)}` : "";
};

/**
 * Deterministic "retrieved-memory" answerer (no model call). Same contract as
 * generateCopilotAnswer: ({ question, items }) -> { raw: { answer, cited, insufficient_memory }, model, usage }.
 * Builds the answer only from retrieved items, so every sentence carries a real [M#] citation.
 */
export async function deterministicAnswer({ items }) {
  const pick = (category, re) =>
    items.filter((m) => m.category === category && (!re || re.test(`${m.title ?? ""} ${m.fact_text}`)));
  const decision = pick("decision", /switch|chang|antibiotic|stopp|start/i)[0] ?? pick("decision")[0];
  const reason = pick("reason")[0];
  const allergies = pick("allergy");
  const followUp = pick("follow_up")[0];

  const parts = [];
  if (decision) parts.push(`${sentence(decision.fact_text)} ${cite(decision)}.`);
  if (reason) parts.push(`The reason recorded: ${sentence(reason.fact_text).toLowerCase()} ${cite(reason)}.`);
  if (allergies.length) {
    parts.push(`Recorded allergies: ${allergies.map((a) => `${a.fact_text} ${cite(a)}`).join("; ")}.`);
  }
  if (decision && followUp) parts.push(`Follow-up: ${followUp.fact_text} ${cite(followUp)}.`);

  const used = [decision, reason, ...allergies, decision ? followUp : null].filter(Boolean);
  return {
    raw: {
      answer: parts.join(" "),
      cited: used.map((m) => `M${m.cite_no}`),
      insufficient_memory: !decision && !reason && !allergies.length,
    },
    model: null,
    usage: { prompt_tokens: null, completion_tokens: null },
  };
}
