import { notFound } from "next/navigation";
import { NotesList } from "@/components/notes/NoteViews";
import { notesFor } from "@/data/clinical";
import { getPatient, patients } from "@/data/patients";

export function generateStaticParams() {
  return patients.map((p) => ({ id: p.id }));
}

export const metadata = { title: "Visit notes · Clinic Decision Memory" };

export default async function PatientNotesPage({ params }) {
  const { id } = await params;
  if (!getPatient(id)) notFound();
  return <NotesList patientId={id} notes={notesFor(id)} />;
}
