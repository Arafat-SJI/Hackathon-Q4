import { notFound } from "next/navigation";
import { NoteDetail } from "@/components/notes/NoteViews";
import { getNoteDetail, loadNote } from "@/lib/db/notes";
import { loadTabPatient } from "@/lib/db/patient-tabs";

export const metadata = { title: "Visit note · Clinic Decision Memory" };

export default async function NoteDetailPage({ params }) {
  const { id, noteId } = await params;
  const { ctx, patient } = await loadTabPatient(id);
  const row = await loadNote(ctx, noteId, patient.id);
  if (!row) notFound();
  return <NoteDetail patientId={id} note={await getNoteDetail(ctx, row)} />;
}
