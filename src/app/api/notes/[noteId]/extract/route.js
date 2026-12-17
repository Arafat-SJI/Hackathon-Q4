import { NextResponse } from "next/server";
import { getApiContext } from "@/lib/api/context";
import { jsonError, notFoundError, serverError } from "@/lib/api/http";
import { loadNote, runNoteExtraction } from "@/lib/db/notes";

// POST /api/notes/[noteId]/extract: explicit, user-triggered AI extraction.
// Unchanged text reuses the stored result instead of calling the model again.
export async function POST(_request, { params }) {
  const { ctx, response } = await getApiContext();
  if (response) return response;

  const { noteId } = await params;
  try {
    const note = await loadNote(ctx, noteId);
    if (!note) return notFoundError("Note not found.");
    const result = await runNoteExtraction(ctx, note);
    if (result.error) return jsonError(result.status ?? 500, result.error.code, result.error.message);
    return NextResponse.json({
      note: { id: result.note.id, status: result.note.extraction_status },
      facts: result.note.extracted_json?.facts?.length ?? 0,
      reused: result.reused,
    });
  } catch (error) {
    console.error(`[api/notes/id/extract] ${error.message}`);
    return serverError();
  }
}
