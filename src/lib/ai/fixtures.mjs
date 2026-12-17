// Mocked extraction used by tests and smoke tests instead of calling OpenAI.
// Shape matches what the model returns for ModelExtractionResult.

export const MOCK_NOTE_TEXT =
  "Patient reports Penicillin allergy causing rash in 2024. Switched antibiotic from Amoxicillin to Azithromycin 500mg daily for 5 days " +
  "due to prior allergic reaction to beta-lactams. Continue Lisinopril 10mg daily. Nurse Sadia to review blood pressure in 2 weeks.";

export const MOCK_EXTRACTION = {
  facts: [
    {
      category: "allergy",
      title: "Penicillin",
      fact_text: "Allergic to Penicillin — rash in 2024",
      source_quote: "Penicillin allergy causing rash in 2024",
      confidence: 0.98,
      owner_name: null,
      due_in_days: null,
      due_date: null,
    },
    {
      category: "decision",
      title: "Antibiotic switch",
      fact_text: "Switched antibiotic from Amoxicillin to Azithromycin 500mg daily for 5 days",
      source_quote: "Switched antibiotic from Amoxicillin to Azithromycin 500mg daily for 5 days",
      confidence: 0.95,
      owner_name: null,
      due_in_days: null,
      due_date: null,
    },
    {
      category: "reason",
      title: "Why switched",
      fact_text: "Prior allergic reaction to beta-lactams",
      source_quote: "due to prior allergic reaction to beta-lactams",
      confidence: 0.9,
      owner_name: null,
      due_in_days: null,
      due_date: null,
    },
    {
      category: "medication",
      title: "Lisinopril",
      fact_text: "Continue Lisinopril 10mg daily",
      source_quote: "Continue lisinopril 10mg daily",
      confidence: 0.93,
      owner_name: null,
      due_in_days: null,
      due_date: null,
    },
    {
      category: "follow_up",
      title: "BP review",
      fact_text: "Review blood pressure in 2 weeks",
      source_quote: "review blood pressure in 2 weeks",
      confidence: 0.84,
      owner_name: "Nurse Sadia",
      due_in_days: 14,
      due_date: null,
    },
    {
      category: "made_up_category",
      title: "Unknown",
      fact_text: "Patient prefers morning appointments",
      source_quote: "not in the note at all",
      confidence: 7,
      owner_name: null,
      due_in_days: -3,
      due_date: "2026-13-45",
    },
    { category: "allergy", title: "dup", fact_text: "Allergic to Penicillin — rash in 2024", source_quote: "", confidence: 0.5 },
    { category: "context", title: "empty", fact_text: " ", source_quote: "", confidence: 0.5 },
  ],
};
