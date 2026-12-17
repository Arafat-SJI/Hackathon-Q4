import { notFound, redirect } from "next/navigation";
import { NoteReview } from "@/components/notes/NoteViews";
import { getReview, loadNote } from "@/lib/db/notes";
import { loadTabPatient } from "@/lib/db/patient-tabs";

export const metadata = { title: "Review extracted facts · Clinic Decision Memory" };

export default async function NoteReviewPage({ params }) {
  const { id, noteId } = await params;
  const { ctx, patient } = await loadTabPatient(id);
  const row = await loadNote(ctx, noteId, patient.id);
  if (!row) notFound();
  // Nothing to review until the user runs extraction from the note.
  if (!["pending_review", "approved", "rejected"].includes(row.extraction_status) || !row.extracted_json?.facts) {
    redirect(`/patients/${id}/notes/${row.id}`);
  }
  return <NoteReview patientId={id} note={await getReview(ctx, row)} />;
}
