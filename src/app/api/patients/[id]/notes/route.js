import { NextResponse } from "next/server";
import { getApiContext } from "@/lib/api/context";
import { invalid, jsonError, notFoundError, readJson, serverError } from "@/lib/api/http";
import { createNote, listNotes, runNoteExtraction } from "@/lib/db/notes";
import { getPatient } from "@/lib/db/patients";
import { validateNoteInput } from "@/lib/db/validation";

// GET /api/patients/[id]/notes: notes with status and saved-memory counts.
export async function GET(_request, { params }) {
  const { ctx, response } = await getApiContext();
  if (response) return response;

  const { id } = await params;
  try {
    const patient = await getPatient(ctx, id);
    if (!patient) return notFoundError("Patient not found.");
    return NextResponse.json({ notes: await listNotes(ctx, patient.id) });
  } catch (error) {
    console.error(`[api/patients/id/notes] ${error.message}`);
    return serverError();
  }
}

// POST /api/patients/[id]/notes: create a draft; `extract: true` (explicit button) also runs extraction.
export async function POST(request, { params }) {
  const { ctx, response } = await getApiContext();
  if (response) return response;

  const { id } = await params;
  const body = await readJson(request);
  if (!body) return invalid("Request body must be valid JSON.");

  const { value, errors } = validateNoteInput(body);
  if (Object.keys(errors).length) return invalid("Please fix the highlighted fields.", errors);

  try {
    const patient = await getPatient(ctx, id);
    if (!patient) return notFoundError("Patient not found.");
    if (patient.archived) return jsonError(409, "archived", "Restore this patient before adding notes.");

    const created = await createNote(ctx, patient, value);
    if (created.error) return serverError(created.error.message);
    if (body.extract !== true) return NextResponse.json({ note: { id: created.note.id, status: "draft" } }, { status: 201 });

    const extracted = await runNoteExtraction(ctx, created.note);
    if (extracted.error) {
      // The draft is saved even when extraction fails; the client can retry from the note.
      return NextResponse.json(
        { note: { id: created.note.id, status: "draft" }, error: extracted.error },
        { status: 201 },
      );
    }
    return NextResponse.json(
      { note: { id: extracted.note.id, status: extracted.note.extraction_status }, reused: extracted.reused },
      { status: 201 },
    );
  } catch (error) {
    console.error(`[api/patients/id/notes] ${error.message}`);
    return serverError();
  }
}
