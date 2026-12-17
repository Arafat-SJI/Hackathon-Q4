// Pure copilot helpers (no server-only imports) so zero-token tests can use them.
import { z } from "zod";

export const MAX_RETRIEVED = 12;
export const MAX_ITEM_CHARS = 300;
export const MAX_HISTORY_MESSAGES = 4;
export const COPILOT_MAX_OUTPUT_TOKENS = 350;
export const SAFETY_CATEGORIES = ["allergy", "medication"];
export const NOT_RECORDED_ANSWER = "No recorded memory answers this question.";

export const CopilotAnswer = z.object({
  answer: z.string().describe("Short answer using only MEMORY, with [M#] markers after each fact."),
  cited: z.array(z.string()).describe('Ids used, e.g. ["M1","M3"].'),
  insufficient_memory: z.boolean().describe("true when MEMORY does not contain the answer."),
});

export const COPILOT_SYSTEM_PROMPT =
  "You are a clinic memory copilot. Answer only using the MEMORY list. Cite every fact with its [M#] id. " +
  "If the memory does not contain the answer, say it is not recorded and set insufficient_memory. " +
  "Do not give new medical advice. Be brief (max 3 sentences).";

const STOP = new Set(
  ("the a an and or but of to in on at for with from by is are was were be been has have had do does did " +
    "what why when where which who whom how any she he her his him they them their patient patients this that " +
    "these those there about into over than then just also not no yes can could should would will may might " +
    "tell show give list me please our your you we it its was get got").split(" "),
);

/** Lowercase keyword terms from a question (3+ alphanumeric chars, no stopwords, max 8). */
export function questionTerms(question) {
  const words = String(question ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && w.length <= 40 && !STOP.has(w));
  const out = [];
  for (const w of words) {
    const stem = w.length > 4 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w;
    if (!out.includes(stem)) out.push(stem);
    if (out.length >= 8) break;
  }
  return out;
}

const INTENTS = [
  ["allergy", /\b(allerg\w*|react\w*|rash|anaphyla\w*|intoleran\w*)\b/i],
  ["medication", /\b(med\w*|drugs?|taking|dose|doses|dosage|prescri\w*|pills?|tablets?)\b/i],
  ["decision", /\b(decid\w*|decision\w*|chang\w*|switch\w*|stopp?\w*|start\w*|plan\w*|why)\b/i],
  ["reason", /\b(why|reason\w*|because|cause\w*)\b/i],
  ["follow_up", /\b(follow[\s-]?ups?|next|due|review|appointment\w*|check\w*|pending|outstanding|scheduled)\b/i],
  ["owner", /\b(who|owner|responsible|assigned)\b/i],
];
const BROAD_RE = /\b(summar\w*|overview|history|everything|all memory|recap)\b/i;

/** Categories a question asks about, plus whether it is a broad "summarize" request. */
export function questionIntent(question) {
  const text = String(question ?? "");
  return {
    categories: INTENTS.filter(([, re]) => re.test(text)).map(([category]) => category),
    broad: BROAD_RE.test(text),
  };
}

export const normalizeQuestion = (q) =>
  String(q ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export const citeOf = (item) => `M${item.cite_no}`;
const clip = (s, n) => {
  const t = String(s ?? "").replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
};

const LABELS = {
  allergy: "Allergy",
  medication: "Medication",
  decision: "Decision",
  reason: "Reason",
  follow_up: "Follow-up",
  context: "Context",
  owner: "Owner",
  preference: "Preference",
  other: "Other",
};

/** Compact MEMORY block: "[M3] (Allergy) Allergic to Penicillin (source: Session A, 2026-12-12)". */
export function buildContext(items) {
  return items
    .map((m) => {
      const source = m.source_title ? ` (source: ${clip(m.source_title, 60)}${m.source_date ? `, ${m.source_date}` : ""})` : "";
      return `[${citeOf(m)}] (${LABELS[m.category] ?? "Other"}) ${clip(m.fact_text, MAX_ITEM_CHARS)}${source}`;
    })
    .join("\n");
}

/** Prompt text: MEMORY, up to 4 recent messages, and the question. */
export function buildCopilotPrompt({ question, items, history = [] }) {
  const recent = history
    .slice(-MAX_HISTORY_MESSAGES)
    .map((m) => `${m.role === "user" ? "Q" : "A"}: ${clip(m.content, MAX_ITEM_CHARS)}`)
    .join("\n");
  return [`MEMORY:\n${buildContext(items)}`, recent ? `RECENT:\n${recent}` : "", `QUESTION: ${clip(question, 500)}`]
    .filter(Boolean)
    .join("\n\n");
}

const MARKER_RE = /\[\s*(M\d{1,5}(?:\s*,\s*M\d{1,5})*)\s*\]/gi;

/**
 * Validates a model answer against the retrieved set. Unknown [M#] markers are dropped,
 * known ones become { cite, memory_id } chips. Returns
 * { content, answer_parts, citations, cited_ids, insufficient_memory, dropped }.
 */
export function parseCopilotAnswer(raw, retrieved) {
  const parsed = CopilotAnswer.safeParse(raw);
  const value = parsed.success ? parsed.data : { answer: "", cited: [], insufficient_memory: true };
  const byCite = new Map(retrieved.map((m) => [citeOf(m).toUpperCase(), m]));
  const used = new Map();
  const dropped = new Set();
  const parts = [];

  let last = 0;
  const answer = String(value.answer ?? "").slice(0, 2000);
  for (const match of answer.matchAll(MARKER_RE)) {
    if (match.index > last) parts.push(answer.slice(last, match.index));
    for (const cite of match[1].split(",").map((c) => c.trim().toUpperCase())) {
      const item = byCite.get(cite);
      if (!item) {
        dropped.add(cite);
        continue;
      }
      used.set(cite, item);
      parts.push({ cite, memory_id: item.id });
    }
    last = match.index + match[0].length;
  }
  if (last < answer.length) parts.push(answer.slice(last));

  // Ids listed in `cited` but never placed inline still count if they were retrieved.
  for (const c of value.cited ?? []) {
    const cite = String(c).replace(/[[\]\s]/g, "").toUpperCase();
    if (byCite.has(cite)) used.set(cite, byCite.get(cite));
    else if (cite) dropped.add(cite);
  }

  const merged = [];
  for (const p of parts) {
    if (typeof p === "string" && typeof merged.at(-1) === "string") merged[merged.length - 1] += p;
    else merged.push(p);
  }
  const answerParts = merged
    .map((p) => (typeof p === "string" ? p.replace(/\s+([.,;:])/g, "$1") : p))
    .filter((p) => p !== "");
  const content = answerParts
    .map((p) => (typeof p === "string" ? p : `[${p.cite}]`))
    .join("")
    .trim();

  const citations = [...used.values()].map((m) => ({
    cite: citeOf(m),
    memory_id: m.id,
    category: m.category,
    text: clip(m.fact_text, MAX_ITEM_CHARS),
    source_note_id: m.source_note_id ?? null,
  }));

  const insufficient = Boolean(value.insufficient_memory) || citations.length === 0;
  return {
    content: content || NOT_RECORDED_ANSWER,
    answer_parts: answerParts.length ? answerParts : [NOT_RECORDED_ANSWER],
    citations,
    cited_ids: citations.map((c) => c.memory_id),
    insufficient_memory: insufficient,
    dropped: [...dropped],
  };
}

/** Answer used when retrieval finds nothing relevant (no model call). */
export function notRecordedAnswer() {
  return {
    content: NOT_RECORDED_ANSWER,
    answer_parts: [NOT_RECORDED_ANSWER],
    citations: [],
    cited_ids: [],
    insufficient_memory: true,
    dropped: [],
  };
}
