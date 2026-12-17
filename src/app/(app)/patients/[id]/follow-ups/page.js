import { PatientFollowUps } from "@/components/follow-ups/FollowUpViews";
import { listPatientFollowUps, listStaffOptions } from "@/lib/db/follow-ups";
import { loadTabPatient } from "@/lib/db/patient-tabs";

export const metadata = { title: "Patient follow-ups · Clinic Decision Memory" };

const FILTERS = ["open", "soon", "completed"];

export default async function PatientFollowUpsPage({ params, searchParams }) {
  const [{ id }, search] = await Promise.all([params, searchParams]);
  const { ctx, patient } = await loadTabPatient(id);
  const filter = FILTERS.includes(search.filter) ? search.filter : "open";
  const [{ items, counts }, staff] = await Promise.all([
    listPatientFollowUps(ctx, patient.id, { filter: search.edit ? "open" : filter }),
    listStaffOptions(ctx),
  ]);
  return (
    <PatientFollowUps
      patientId={id}
      view={{
        items,
        counts,
        filter: search.edit ? "open" : filter,
        editId: typeof search.edit === "string" ? search.edit : null,
        adding: search.add === "1" && !patient.archived,
        staff,
      }}
    />
  );
}
