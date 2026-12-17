// Bridge between database patients and the sample content that later phases
// (notes, memory, timeline, copilot, follow-ups) still render from src/data.
//
// The four seeded demo patients keep their original slug ("ayesha-rahman"), so
// the static designs keep working at /patients/<uuid>/... and old slug links
// still resolve. Patients created in the app have no sample key.

export const SAMPLE_SLUG_BY_CODE = {
  "P-0012": { slug: "ayesha-rahman", name: "Ayesha Rahman" },
  "P-0013": { slug: "rafiq-hasan", name: "Rafiq Hasan" },
  "P-0014": { slug: "nusrat-jahan", name: "Nusrat Jahan" },
  "P-0015": { slug: "imran-chowdhury", name: "Imran Chowdhury" },
};

export const SAMPLE_CODE_BY_SLUG = Object.fromEntries(
  Object.entries(SAMPLE_SLUG_BY_CODE).map(([code, { slug }]) => [slug, code]),
);

/** Slug of the static sample content for a patient row, or null. */
export function sampleKeyFor(row) {
  const sample = SAMPLE_SLUG_BY_CODE[row?.patient_code];
  return sample && row.is_demo && row.full_name === sample.name ? sample.slug : null;
}
