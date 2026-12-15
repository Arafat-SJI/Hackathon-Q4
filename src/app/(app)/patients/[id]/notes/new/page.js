import { notFound } from "next/navigation";
import { NoteForm } from "@/components/notes/NoteViews";
import { getPatient, patients } from "@/data/patients";

export function generateStaticParams() {
  return patients.map((p) => ({ id: p.id }));
}

export const metadata = { title: "Add visit note · Clinic Decision Memory" };

export default async function NewNotePage({ params }) {
  const { id } = await params;
  if (!getPatient(id)) notFound();
  return <NoteForm />;
}
