import { NextResponse } from "next/server";
import { getApiContext } from "@/lib/api/context";
import { invalid, jsonError, notFoundError, readJson, serverError } from "@/lib/api/http";
import { getReview, loadNote, submitReview } from "@/lib/db/notes";

// GET /api/notes/[noteId]/review: extracted facts + fresh conflict check against active memory.
export async function GET(_request, { params }) {
  const { ctx, response } = await getApiContext();
  if (response) return response;

  const { noteId } = await params;
  try {
    const note = await loadNote(ctx, noteId);
    if (!note) return notFoundError("Note not found.");
    return NextResponse.json({ review: await getReview(ctx, note) });
  } catch (error) {
    console.error(`[api/notes/id/review] ${error.message}`);
    return serverError();
  }
}

// POST /api/notes/[noteId]/review: { decisions: [{ index, action, fact_text?, category?, resolution? }] }.
export async function POST(request, { params }) {
  const { ctx, response } = await getApiContext();
  if (response) return response;

  const { noteId } = await params;
  const body = await readJson(request);
  if (!body || !Array.isArray(body.decisions)) return invalid("Send a decisions array.");

  try {
    const note = await loadNote(ctx, noteId);
    if (!note) return notFoundError("Note not found.");
    const outcome = await submitReview(ctx, note, body.decisions);
    if (outcome.error) {
      if (outcome.status === 422) return invalid(outcome.error.message, outcome.error.fields);
      if (outcome.status === 409) return jsonError(409, outcome.error.code, outcome.error.message);
      return serverError(outcome.error.message);
    }
    return NextResponse.json({ result: outcome.result });
  } catch (error) {
    console.error(`[api/notes/id/review] ${error.message}`);
    return serverError();
  }
}
