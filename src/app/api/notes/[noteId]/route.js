import { NextResponse } from "next/server";
import { getApiContext } from "@/lib/api/context";
import { invalid, jsonError, notFoundError, readJson, serverError } from "@/lib/api/http";
import { getNoteDetail, loadNote, updateNote } from "@/lib/db/notes";
import { validateNoteInput } from "@/lib/db/validation";

// GET /api/notes/[noteId]: note detail + extracted facts.
export async function GET(_request, { params }) {
  const { ctx, response } = await getApiContext();
  if (response) return response;

  const { noteId } = await params;
  try {
    const note = await loadNote(ctx, noteId);
    if (!note) return notFoundError("Note not found.");
    return NextResponse.json({ note: await getNoteDetail(ctx, note) });
  } catch (error) {
    console.error(`[api/notes/id] ${error.message}`);
    return serverError();
  }
}

// PATCH /api/notes/[noteId]: edit a note that is not approved. Text changes reset extraction.
export async function PATCH(request, { params }) {
  const { ctx, response } = await getApiContext();
  if (response) return response;

  const { noteId } = await params;
  const body = await readJson(request);
  if (!body) return invalid("Request body must be valid JSON.");

  const { value, errors } = validateNoteInput(body, { partial: true });
  if (Object.keys(errors).length) return invalid("Please fix the highlighted fields.", errors);

  try {
    const note = await loadNote(ctx, noteId);
    if (!note) return notFoundError("Note not found.");
    const result = await updateNote(ctx, note, value);
    if (result.error) {
      if (result.status === 409) return jsonError(409, result.error.code, result.error.message);
      return serverError(result.error.message);
    }
    return NextResponse.json({ note: { id: result.note.id, status: result.note.extraction_status } });
  } catch (error) {
    console.error(`[api/notes/id] ${error.message}`);
    return serverError();
  }
}
