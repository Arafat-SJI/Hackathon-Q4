import { notFound } from "next/navigation";
import { NoteReview } from "@/components/notes/NoteViews";
import { getNote, notes } from "@/data/clinical";

export function generateStaticParams() {
  return notes.map((n) => ({ id: n.patientId, noteId: n.id }));
}

export const metadata = { title: "Review extracted facts · Clinic Decision Memory" };

export default async function NoteReviewPage({ params }) {
  const { id, noteId } = await params;
  const note = getNote(id, noteId);
  if (!note) notFound();
  return <NoteReview note={note} />;
}
