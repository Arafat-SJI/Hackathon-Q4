// Sample demo patients shared by onboarding ("Load sample demo patients") and
// scripts/seed-demo.mjs. Plain .mjs so Node scripts and Next can both import it.
// Values mirror src/data/patients.js (the Stitch designs).

export const SAMPLE_PATIENTS = [
  {
    patient_code: "P-0012",
    full_name: "Ayesha Rahman",
    dob: "1992-05-14",
    sex: "F",
    phone: "+880 1711-004512",
    emergency_contact_name: "Tariq Rahman",
    emergency_contact_relation: "Spouse",
    emergency_contact_phone: "+880 1711-004599",
    avatar_url: "/images/avatar-ayesha.jpg",
    owner: "doctor",
  },
  {
    patient_code: "P-0013",
    full_name: "Rafiq Hasan",
    dob: "1968-03-22",
    sex: "M",
    phone: "+880 1711-004513",
    emergency_contact_name: "Farida Hasan",
    emergency_contact_relation: "Spouse",
    emergency_contact_phone: "+880 1711-004598",
    avatar_url: null,
    owner: "doctor",
  },
  {
    patient_code: "P-0014",
    full_name: "Nusrat Jahan",
    dob: "1999-08-09",
    sex: "F",
    phone: "+880 1711-004514",
    emergency_contact_name: "Kamal Jahan",
    emergency_contact_relation: "Father",
    emergency_contact_phone: "+880 1711-004597",
    avatar_url: null,
    owner: "nurse",
  },
  {
    patient_code: "P-0015",
    full_name: "Imran Chowdhury",
    dob: "1981-02-03",
    sex: "M",
    phone: "+880 1711-004515",
    emergency_contact_name: "Sabina Chowdhury",
    emergency_contact_relation: "Spouse",
    emergency_contact_phone: "+880 1711-004596",
    avatar_url: null,
    owner: "doctor",
  },
];

export const SAMPLE_PATIENT_NAMES = SAMPLE_PATIENTS.map((p) => p.full_name);

/**
 * Rows ready for public.patients. `doctorId` / `nurseId` are profile ids (or null).
 * Insert with upsert on (clinic_id, patient_code) and ignoreDuplicates so reruns are safe.
 */
export function buildSamplePatientRows({ clinicId, createdBy = null, doctorId = null, nurseId = null }) {
  return SAMPLE_PATIENTS.map(({ owner, ...patient }) => ({
    ...patient,
    clinic_id: clinicId,
    primary_doctor_id: owner === "nurse" ? (nurseId ?? doctorId) : doctorId,
    created_by: createdBy,
    is_demo: true,
  }));
}

// Baseline "known basics" per sample patient (what the design shows as allergies /
// medications). Seeded as verified, active memory so counts and the allergy banner are real.
export const SAMPLE_BASELINE_MEMORY = {
  "P-0012": { allergies: ["Penicillin"], medications: ["Azithromycin", "Lisinopril"] },
  "P-0013": { allergies: [], medications: ["Metformin", "Amlodipine"] },
  "P-0014": { allergies: ["Sulfa"], medications: [] },
  "P-0015": { allergies: [], medications: [] },
};

/** Memory rows (without patient_id) for one sample patient code. */
export function baselineMemoryFor(patientCode) {
  const spec = SAMPLE_BASELINE_MEMORY[patientCode] ?? { allergies: [], medications: [] };
  return [
    ...spec.allergies.map((name) => ({
      category: "allergy",
      title: name,
      fact_text: `Allergic to ${name}`,
      details: { drug: name },
    })),
    ...spec.medications.map((name) => ({
      category: "medication",
      title: name,
      fact_text: `Currently taking ${name}`,
      details: { drug: name },
    })),
  ];
}
