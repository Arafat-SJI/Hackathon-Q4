// Zero-token tests for the extraction pipeline: schema validation, quote
// verification/highlights, conflict detection and review planning.
// Uses a mocked model response only. Never calls OpenAI.
//
// Usage: npm run test:extraction
import assert from "node:assert/strict";
import {
  ExtractionResult,
  MAX_FACTS,
  buildPrompt,
  buildSegments,
  detectConflicts,
  locateQuote,
  matchStaff,
  normalizeExtraction,
  planReview,
  resolveDueDate,
  truncateNote,
} from "../src/lib/ai/extraction-core.mjs";
import { MOCK_EXTRACTION, MOCK_NOTE_TEXT } from "../src/lib/ai/fixtures.mjs";

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`ok    ${name}`);
  } catch (error) {
    console.error(`FAIL  ${name}\n      ${error.message}`);
    process.exitCode = 1;
  }
}

const { facts, dropped } = normalizeExtraction(MOCK_EXTRACTION, MOCK_NOTE_TEXT);

test("normalized result passes the zod schema", () => {
  const strip = facts.map(({ index, quote_verified, quote_start, quote_end, ...f }) => f);
  assert.equal(ExtractionResult.safeParse({ facts: strip }).success, true);
});

test("invalid / duplicate facts are dropped and values clamped", () => {
  assert.equal(dropped, 2);
  assert.equal(facts.length, 6);
  assert.ok(facts.every((f) => f.confidence >= 0 && f.confidence <= 1));
  assert.equal(facts.find((f) => f.category === "other")?.category, "other");
});

test("exact quotes are verified, paraphrased quotes fall back to fuzzy match", () => {
  const allergy = facts.find((f) => f.category === "allergy");
  assert.equal(allergy.quote_verified, true);
  assert.equal(MOCK_NOTE_TEXT.slice(allergy.quote_start, allergy.quote_end), allergy.source_quote);
  const fuzzy = locateQuote(MOCK_NOTE_TEXT, "switched antibiotic from amoxicillin to   azithromycin");
  assert.ok(fuzzy && fuzzy.exact === false);
  assert.equal(locateQuote(MOCK_NOTE_TEXT, "patient has diabetes insipidus"), null);
});

test("highlight segments rebuild the full note text", () => {
  const segments = buildSegments(MOCK_NOTE_TEXT, facts);
  const joined = segments.map((s) => (typeof s === "string" ? s : s.text)).join("");
  assert.equal(joined, MOCK_NOTE_TEXT);
  assert.ok(segments.some((s) => s.mark === "allergy"));
  assert.ok(segments.some((s) => s.mark === "followup"));
});

test("conflicts: negative allergy contradiction, medication update, duplicate", () => {
  const memory = [
    { id: "m1", cite_no: 1, category: "allergy", title: "NKDA", fact_text: "No known drug allergies" },
    { id: "m2", cite_no: 2, category: "medication", title: "Lisinopril", fact_text: "Currently taking Lisinopril 5mg" },
    { id: "m3", cite_no: 3, category: "decision", title: "x", fact_text: "Switched antibiotic from Amoxicillin to Azithromycin 500mg daily for 5 days" },
  ];
  const conflicts = detectConflicts(facts, memory);
  const kinds = Object.fromEntries(facts.map((f, i) => [f.category, conflicts[i]?.kind ?? null]));
  assert.equal(kinds.allergy, "contradiction");
  assert.equal(kinds.medication, "update");
  assert.equal(kinds.decision, "duplicate");
  assert.equal(kinds.follow_up, null);
});

test("staff matching and due dates", () => {
  const staff = [
    { id: "s1", full_name: "Sadia Islam" },
    { id: "s2", full_name: "Dr. Karim Ahmed" },
  ];
  assert.equal(matchStaff("Nurse Sadia", staff)?.id, "s1");
  assert.equal(matchStaff("Dr. Karim Ahmed", staff)?.id, "s2");
  assert.equal(matchStaff("Someone Else", staff), null);
  assert.equal(resolveDueDate({ due_date: null, due_in_days: 14 }, "2026-12-15T04:30:00Z"), "2026-12-29");
  assert.equal(resolveDueDate({ due_date: "2027-01-05", due_in_days: 14 }, "2026-12-15T04:30:00Z"), "2027-01-05");
  assert.equal(resolveDueDate({ due_date: "not a date", due_in_days: null }, null), null);
});

test("review plan: approve, edit, reject, conflict resolutions, follow-up owner", () => {
  const memory = [{ id: "m1", cite_no: 1, category: "allergy", title: "NKDA", fact_text: "No known drug allergies" }];
  const conflicts = detectConflicts(facts, memory);
  const allergyIndex = facts.findIndex((f) => f.category === "allergy");
  const followIndex = facts.findIndex((f) => f.category === "follow_up");
  const decisionIndex = facts.findIndex((f) => f.category === "decision");
  const reasonIndex = facts.findIndex((f) => f.category === "reason");

  const missing = planReview({ facts, conflicts, decisions: [{ index: allergyIndex, action: "approve" }], staff: [], visitAt: null });
  assert.ok(missing.errors[allergyIndex], "unresolved conflict must be an error");

  const plan = planReview({
    facts,
    conflicts,
    staff: [{ id: "s1", full_name: "Sadia Islam" }],
    visitAt: "2026-12-15T04:30:00Z",
    decisions: [
      { index: allergyIndex, action: "approve", resolution: "replace" },
      { index: decisionIndex, action: "edit", fact_text: "Switched Amoxicillin to Azithromycin 500mg x5 days" },
      { index: followIndex, action: "approve" },
      { index: reasonIndex, action: "reject" },
    ],
  });
  assert.deepEqual(plan.errors, {});
  assert.equal(plan.items.length, 3);
  assert.equal(plan.items.find((i) => i.category === "allergy").supersede_id, "m1");
  assert.equal(plan.items.find((i) => i.category === "decision").edited, true);
  const fu = plan.items.find((i) => i.category === "follow_up").follow_up;
  assert.equal(fu.owner_id, "s1");
  assert.equal(fu.due_date, "2026-12-29");
  assert.equal(plan.review.length, facts.length);

  const keep = planReview({ facts, conflicts, staff: [], visitAt: null, decisions: [{ index: allergyIndex, action: "approve", resolution: "keep_existing" }] });
  assert.equal(keep.items.length, 0);
});

test("prompt is compact and notes are truncated", () => {
  const long = "x".repeat(10000);
  assert.equal(truncateNote(long).length, 6000);
  assert.ok(buildPrompt({ text: long, noteType: "consultation" }).length < 6100);
  assert.ok(MAX_FACTS <= 15);
});

console.log(`\n${passed} passed${process.exitCode ? ", some FAILED" : ""}. OpenAI calls made: 0`);
