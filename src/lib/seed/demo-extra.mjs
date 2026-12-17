// Extra demo data so every table has a realistic amount of rows. Seeded by
// scripts/seed-demo.mjs (idempotent). Fictional people, clinics and contact details.

// Additional staff in the main demo clinic. `key` is used by owners/authors below.
export const EXTRA_STAFF = [
  { key: "doctor2", email: "farhana.haque@dhakaclinic.org", full_name: "Dr. Farhana Haque", role: "doctor", title: "Family Physician" },
  { key: "nurse2", email: "rumana.akter@dhakaclinic.org", full_name: "Rumana Akter", role: "nurse", title: "Staff Nurse" },
  { key: "doctor3", email: "mahmud.hossain@dhakaclinic.org", full_name: "Dr. Mahmud Hossain", role: "doctor", title: "Internal Medicine" },
];

// Other demo clinics, each with one admin account.
export const EXTRA_CLINICS = [
  { name: "Gulshan Family Health Centre", slug: "gulshan-family-health", admin: { email: "admin@gulshanhealth.org", full_name: "Nadia Chowdhury" } },
  { name: "Mirpur Community Clinic", slug: "mirpur-community-clinic", admin: { email: "admin@mirpurclinic.org", full_name: "Rashed Karim" } },
  { name: "Uttara Primary Care", slug: "uttara-primary-care", admin: { email: "admin@uttaracare.org", full_name: "Sumaiya Rahman" } },
  { name: "Mohammadpur Health Point", slug: "mohammadpur-health-point", admin: { email: "admin@mohammadpurhealth.org", full_name: "Jahid Hasan" } },
  { name: "Banani Wellness Clinic", slug: "banani-wellness-clinic", admin: { email: "admin@bananiwellness.org", full_name: "Tahmina Akter" } },
  { name: "Chattogram City Clinic", slug: "chattogram-city-clinic", admin: { email: "admin@ctgcityclinic.org", full_name: "Imtiaz Uddin" } },
  { name: "Sylhet Green Clinic", slug: "sylhet-green-clinic", admin: { email: "admin@sylhetgreen.org", full_name: "Fahmida Begum" } },
  { name: "Rajshahi Care Centre", slug: "rajshahi-care-centre", admin: { email: "admin@rajshahicare.org", full_name: "Masud Rana" } },
  { name: "Khulna Riverside Clinic", slug: "khulna-riverside-clinic", admin: { email: "admin@khulnariverside.org", full_name: "Shirin Sultana" } },
];

const phone = (n) => `+880 1711-0045${n}`;

// More patients in the main demo clinic. `owner` = staff key of the primary doctor.
export const EXTRA_PATIENTS = [
  { patient_code: "P-0016", full_name: "Shafiqul Islam", dob: "1959-11-02", sex: "M", owner: "doctor3" },
  { patient_code: "P-0017", full_name: "Taslima Begum", dob: "1987-04-19", sex: "F", owner: "doctor2" },
  { patient_code: "P-0018", full_name: "Kamrul Hasan", dob: "1975-07-30", sex: "M", owner: "doctor" },
  { patient_code: "P-0019", full_name: "Rokeya Sultana", dob: "1950-12-08", sex: "F", owner: "doctor3" },
  { patient_code: "P-0020", full_name: "Arif Mahmud", dob: "1993-01-25", sex: "M", owner: "doctor" },
  { patient_code: "P-0021", full_name: "Sharmin Akter", dob: "2001-06-14", sex: "F", owner: "doctor2" },
  { patient_code: "P-0022", full_name: "Mizanur Rahman", dob: "1964-09-03", sex: "M", owner: "doctor" },
  { patient_code: "P-0023", full_name: "Farzana Yasmin", dob: "1979-02-27", sex: "F", owner: "doctor2" },
  { patient_code: "P-0024", full_name: "Habibur Rahman", dob: "1955-05-11", sex: "M", owner: "doctor3" },
  { patient_code: "P-0025", full_name: "Nasima Khatun", dob: "1968-10-21", sex: "F", owner: "doctor3" },
].map((p, i) => ({ ...p, phone: phone(16 + i) }));

// Reviewed notes for the extra patients. Same shape as DEMO_HISTORY.
export const EXTRA_HISTORY = [
  {
    patient_code: "P-0016",
    title: "COPD review",
    note_type: "follow_up",
    days_ago: 18,
    author: "doctor3",
    text:
      "Breathless on exertion, SpO2 94%. Started Tiotropium inhaler once daily. " +
      "Stopped Propranolol because it can worsen bronchospasm. Nurse Rumana to arrange pulmonary rehab referral within 2 weeks.",
    facts: [
      { category: "medication", title: "Tiotropium", fact_text: "Tiotropium inhaler once daily", quote: "Started Tiotropium inhaler once daily" },
      { category: "decision", title: "Propranolol stopped", fact_text: "Stopped Propranolol", quote: "Stopped Propranolol" },
      { category: "reason", title: "Why Propranolol was stopped", fact_text: "Propranolol can worsen bronchospasm", quote: "it can worsen bronchospasm" },
      {
        category: "follow_up",
        title: "Pulmonary rehab referral",
        fact_text: "Arrange pulmonary rehab referral within 2 weeks",
        quote: "arrange pulmonary rehab referral within 2 weeks",
        follow_up: { owner: "nurse2", due: 4, priority: "normal" },
      },
    ],
  },
  {
    patient_code: "P-0017",
    title: "Antenatal visit",
    note_type: "consultation",
    days_ago: 6,
    author: "doctor2",
    text:
      "28 weeks pregnant. Gestational diabetes confirmed on OGTT. Started Insulin instead of Metformin due to patient preference after counselling. " +
      "Dr. Farhana to review glucose diary in 1 week.",
    facts: [
      { category: "context", title: "Pregnancy", fact_text: "28 weeks pregnant with gestational diabetes", quote: "Gestational diabetes confirmed on OGTT" },
      { category: "decision", title: "Insulin started", fact_text: "Started Insulin instead of Metformin", quote: "Started Insulin instead of Metformin" },
      { category: "reason", title: "Why Insulin", fact_text: "Patient preference after counselling", quote: "patient preference after counselling" },
      {
        category: "follow_up",
        title: "Glucose diary review",
        fact_text: "Review glucose diary in 1 week",
        quote: "review glucose diary in 1 week",
        follow_up: { owner: "doctor2", due: 1, priority: "high" },
      },
    ],
  },
  {
    patient_code: "P-0018",
    title: "Gout flare",
    note_type: "consultation",
    days_ago: 15,
    author: "doctor",
    text:
      "Acute gout in right big toe. Prescribed Colchicine 500mcg twice daily. Avoid Allopurinol until the flare settles. " +
      "Known Penicillin allergy with hives. Check uric acid in 6 weeks.",
    facts: [
      { category: "medication", title: "Colchicine", fact_text: "Colchicine 500mcg twice daily", quote: "Prescribed Colchicine 500mcg twice daily" },
      { category: "decision", title: "Allopurinol deferred", fact_text: "Avoid Allopurinol until the flare settles", quote: "Avoid Allopurinol until the flare settles" },
      { category: "allergy", title: "Penicillin", fact_text: "Allergic to Penicillin — hives", quote: "Known Penicillin allergy with hives" },
      {
        category: "follow_up",
        title: "Uric acid check",
        fact_text: "Check uric acid in 6 weeks",
        quote: "Check uric acid in 6 weeks",
        follow_up: { owner: "doctor", due: 27, priority: "normal" },
      },
    ],
  },
  {
    patient_code: "P-0019",
    title: "Atrial fibrillation",
    note_type: "consultation",
    days_ago: 30,
    author: "doctor3",
    text:
      "New atrial fibrillation on ECG. Started Apixaban 5mg twice daily to reduce stroke risk. " +
      "Chose Apixaban over Warfarin because INR monitoring is difficult for her. Dr. Mahmud to review kidney function in 3 months.",
    facts: [
      { category: "medication", title: "Apixaban", fact_text: "Apixaban 5mg twice daily", quote: "Started Apixaban 5mg twice daily" },
      { category: "decision", title: "Anticoagulant choice", fact_text: "Chose Apixaban over Warfarin", quote: "Chose Apixaban over Warfarin" },
      { category: "reason", title: "Why not Warfarin", fact_text: "INR monitoring is difficult for her", quote: "INR monitoring is difficult for her" },
      {
        category: "follow_up",
        title: "Kidney function review",
        fact_text: "Review kidney function in 3 months",
        quote: "review kidney function in 3 months",
        follow_up: { owner: "doctor3", due: 60, priority: "normal" },
      },
    ],
  },
  {
    patient_code: "P-0020",
    title: "Low mood",
    note_type: "consultation",
    days_ago: 15,
    author: "doctor",
    text:
      "Low mood for 3 months, PHQ-9 score 14. Started Sertraline 50mg daily. Referred for counselling. " +
      "Nurse Sadia to phone in 2 weeks to check side effects.",
    facts: [
      { category: "context", title: "PHQ-9", fact_text: "Low mood for 3 months, PHQ-9 score 14", quote: "Low mood for 3 months, PHQ-9 score 14" },
      { category: "medication", title: "Sertraline", fact_text: "Sertraline 50mg daily", quote: "Started Sertraline 50mg daily" },
      {
        category: "follow_up",
        title: "Side-effect phone call",
        fact_text: "Phone in 2 weeks to check side effects",
        quote: "phone in 2 weeks to check side effects",
        follow_up: { owner: "nurse", due: -1, priority: "high" },
      },
    ],
  },
  {
    patient_code: "P-0021",
    title: "Urinary infection",
    note_type: "phone",
    days_ago: 3,
    author: "doctor2",
    text: "Dysuria for 2 days. Sulfa allergy causes rash, so avoided Co-trimoxazole. Prescribed Nitrofurantoin 100mg twice daily for 5 days.",
    facts: [
      { category: "allergy", title: "Sulfa", fact_text: "Allergic to Sulfa — rash", quote: "Sulfa allergy causes rash" },
      { category: "decision", title: "Co-trimoxazole avoided", fact_text: "Avoided Co-trimoxazole", quote: "avoided Co-trimoxazole" },
      { category: "reason", title: "Why Co-trimoxazole was avoided", fact_text: "Sulfa allergy causes rash", quote: "Sulfa allergy causes rash" },
      { category: "medication", title: "Nitrofurantoin", fact_text: "Nitrofurantoin 100mg twice daily for 5 days", quote: "Nitrofurantoin 100mg twice daily for 5 days" },
    ],
  },
  {
    patient_code: "P-0022",
    title: "Kidney function review",
    note_type: "follow_up",
    days_ago: 20,
    author: "doctor",
    text:
      "eGFR 42, CKD stage 3b. Stopped Ibuprofen to protect kidney function. Reduced Metformin to 500mg twice daily because of low eGFR. " +
      "Dr. Karim to repeat eGFR in 3 months.",
    facts: [
      { category: "decision", title: "Ibuprofen stopped", fact_text: "Stopped Ibuprofen", quote: "Stopped Ibuprofen" },
      { category: "reason", title: "Why Ibuprofen was stopped", fact_text: "To protect kidney function (eGFR 42)", quote: "to protect kidney function" },
      { category: "decision", title: "Metformin reduced", fact_text: "Reduced Metformin to 500mg twice daily because of low eGFR", quote: "Reduced Metformin to 500mg twice daily because of low eGFR" },
      {
        category: "follow_up",
        title: "Repeat eGFR",
        fact_text: "Repeat eGFR in 3 months",
        quote: "repeat eGFR in 3 months",
        follow_up: { owner: "doctor", due: 70, priority: "normal" },
      },
    ],
  },
  {
    patient_code: "P-0023",
    title: "Thyroid results",
    note_type: "follow_up",
    days_ago: 10,
    author: "doctor2",
    text: "TSH 9.8, hypothyroidism confirmed. Started Levothyroxine 50mcg each morning. Recheck TSH in 6 weeks.",
    facts: [
      { category: "context", title: "Hypothyroidism", fact_text: "TSH 9.8, hypothyroidism confirmed", quote: "TSH 9.8, hypothyroidism confirmed" },
      { category: "medication", title: "Levothyroxine", fact_text: "Levothyroxine 50mcg each morning", quote: "Started Levothyroxine 50mcg each morning" },
      {
        category: "follow_up",
        title: "TSH recheck",
        fact_text: "Recheck TSH in 6 weeks",
        quote: "Recheck TSH in 6 weeks",
        follow_up: { owner: "doctor2", due: 32, priority: "low" },
      },
    ],
  },
  {
    patient_code: "P-0024",
    title: "Post-MI follow-up",
    note_type: "handoff",
    days_ago: 8,
    author: "doctor3",
    text:
      "Discharged after heart attack in November. Continue Aspirin 75mg and Atorvastatin 80mg daily. " +
      "Clopidogrel added for 12 months after stent. Nurse Rumana to book cardiac rehab.",
    facts: [
      { category: "medication", title: "Aspirin", fact_text: "Aspirin 75mg daily", quote: "Continue Aspirin 75mg" },
      { category: "medication", title: "Atorvastatin", fact_text: "Atorvastatin 80mg daily", quote: "Atorvastatin 80mg daily" },
      { category: "decision", title: "Clopidogrel added", fact_text: "Clopidogrel added for 12 months after stent", quote: "Clopidogrel added for 12 months after stent" },
      {
        category: "follow_up",
        title: "Cardiac rehab booking",
        fact_text: "Book cardiac rehab",
        quote: "book cardiac rehab",
        follow_up: { owner: "nurse2", due: -3, priority: "normal", completed: true },
      },
    ],
  },
  {
    patient_code: "P-0025",
    title: "Knee osteoarthritis",
    note_type: "consultation",
    days_ago: 34,
    author: "doctor3",
    text:
      "Knee osteoarthritis, both knees. NSAID gel instead of oral NSAIDs because of peptic ulcer history. " +
      "Physiotherapy exercises given. Review in 4 weeks.",
    facts: [
      { category: "decision", title: "Topical NSAID", fact_text: "NSAID gel instead of oral NSAIDs", quote: "NSAID gel instead of oral NSAIDs" },
      { category: "reason", title: "Why no oral NSAIDs", fact_text: "Peptic ulcer history", quote: "peptic ulcer history" },
      {
        category: "follow_up",
        title: "Knee review",
        fact_text: "Review knee pain in 4 weeks",
        quote: "Review in 4 weeks",
        follow_up: { owner: "doctor3", due: -6, priority: "high" },
      },
    ],
  },
];

// Saved copilot sessions (answers are built from the note's stored memory, no model call).
export const DEMO_CHATS = [
  { patient_code: "P-0013", note_title: "Diabetes review", question: "Why was Rafiq's Metformin increased?", author: "nurse", days_ago: 20 },
  { patient_code: "P-0015", note_title: "Back pain consultation", question: "Why should Imran avoid NSAIDs?", author: "nurse2", days_ago: 11 },
  { patient_code: "P-0016", note_title: "COPD review", question: "Why was Propranolol stopped?", author: "nurse2", days_ago: 17 },
  { patient_code: "P-0017", note_title: "Antenatal visit", question: "Why Insulin instead of Metformin?", author: "nurse", days_ago: 5 },
  { patient_code: "P-0018", note_title: "Gout flare", question: "Any allergies before prescribing?", author: "doctor2", days_ago: 14 },
  { patient_code: "P-0019", note_title: "Atrial fibrillation", question: "Why Apixaban and not Warfarin?", author: "doctor", days_ago: 29 },
  { patient_code: "P-0020", note_title: "Low mood", question: "What was started for Arif's low mood?", author: "nurse", days_ago: 14 },
  { patient_code: "P-0021", note_title: "Urinary infection", question: "Why was Co-trimoxazole avoided?", author: "nurse2", days_ago: 2 },
  { patient_code: "P-0022", note_title: "Kidney function review", question: "Why was Ibuprofen stopped?", author: "doctor3", days_ago: 19 },
  { patient_code: "P-0023", note_title: "Thyroid results", question: "When is the next TSH check?", author: "nurse", days_ago: 9 },
  { patient_code: "P-0024", note_title: "Post-MI follow-up", question: "How long should Clopidogrel continue?", author: "doctor", days_ago: 7 },
  { patient_code: "P-0025", note_title: "Knee osteoarthritis", question: "Why NSAID gel instead of tablets?", author: "nurse2", days_ago: 33 },
];
