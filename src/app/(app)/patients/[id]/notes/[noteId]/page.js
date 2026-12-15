import { notFound } from "next/navigation";
import { NoteDetail } from "@/components/notes/NoteViews";
import { getNote, notes } from "@/data/clinical";

export function generateStaticParams() {
  return notes.map((n) => ({ id: n.patientId, noteId: n.id }));
}

export const metadata = { title: "Visit note · Clinic Decision Memory" };

export default async function NoteDetailPage({ params }) {
  const { id, noteId } = await params;
  const note = getNote(id, noteId);
  if (!note) notFound();
  return <NoteDetail note={note} />;
}
