import { NotesList } from "@/components/notes/NoteViews";
import TabEmptyState from "@/components/patients/TabEmptyState";
import { listNotes } from "@/lib/db/notes";
import { loadTabPatient } from "@/lib/db/patient-tabs";

export const metadata = { title: "Visit notes · Clinic Decision Memory" };

export default async function PatientNotesPage({ params }) {
  const { id } = await params;
  const { ctx, patient } = await loadTabPatient(id);
  const notes = await listNotes(ctx, patient.id);
  if (!notes.length) {
    return (
      <TabEmptyState patient={patient} title="No visit notes yet">
        Use Add visit note to write the first note. Memory is only extracted when you ask for it.
      </TabEmptyState>
    );
  }
  return <NotesList patientId={id} notes={notes} />;
}
