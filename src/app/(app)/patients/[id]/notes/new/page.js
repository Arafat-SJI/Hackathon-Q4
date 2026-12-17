import { notFound, redirect } from "next/navigation";
import { NoteForm } from "@/components/notes/NoteViews";
import { DEFAULT_TZ, zonedLocalInput } from "@/lib/db/format";
import { loadNote } from "@/lib/db/notes";
import { loadTabPatient } from "@/lib/db/patient-tabs";

export const metadata = { title: "Add visit note · Clinic Decision Memory" };

// `?edit=<noteId>` opens the same form for a note that has not been approved yet.
export default async function NewNotePage({ params, searchParams }) {
  const [{ id }, { edit }] = await Promise.all([params, searchParams]);
  const { ctx, patient } = await loadTabPatient(id);
  const timeZone = ctx.clinic?.timezone || DEFAULT_TZ;

  let note = null;
  if (edit) {
    const row = await loadNote(ctx, edit, patient.id);
    if (!row) notFound();
    if (row.extraction_status === "approved" || row.extraction_status === "extracting") {
      redirect(`/patients/${id}/notes/${row.id}`);
    }
    note = {
      id: row.id,
      title: row.title ?? "",
      visitLocal: zonedLocalInput(new Date(row.visit_at), timeZone),
      noteType: row.note_type,
      rawText: row.raw_text,
    };
  }

  return (
    <NoteForm
      key={note?.id ?? "new"}
      patientId={id}
      note={note}
      defaultVisitLocal={zonedLocalInput(new Date(), timeZone)}
    />
  );
}
