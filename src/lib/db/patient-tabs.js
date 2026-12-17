import "server-only";
import { notFound } from "next/navigation";
import { getPageContext } from "@/lib/auth/page-context";
import { getPatient } from "@/lib/db/patients";

/**
 * Resolves the patient for a patient sub-page (notes, memory, timeline, copilot,
 * follow-ups). Calls notFound() when the patient does not exist or belongs to
 * another clinic. `slug` is the key of the static sample content for the four
 * seeded demo patients (null for every other patient); real data for these tabs
 * arrives in later phases.
 */
export async function loadTabPatient(param) {
  const ctx = await getPageContext();
  const patient = await getPatient(ctx, param);
  if (!patient) notFound();
  return { ctx, patient, slug: patient.sampleKey };
}
