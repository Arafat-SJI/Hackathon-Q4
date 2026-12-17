import { NextResponse } from "next/server";
import { getApiContext } from "@/lib/api/context";
import { invalid, jsonError, notFoundError, readJson, serverError } from "@/lib/api/http";
import { sendQuestion } from "@/lib/db/chat";
import { getPatient } from "@/lib/db/patients";

// POST /api/patients/[id]/chat { session_id?, question }: memory-first answer.
// The only endpoint that may call the chat model, and only when memory is relevant.
export async function POST(request, { params }) {
  const { ctx, response } = await getApiContext();
  if (response) return response;

  const { id } = await params;
  const body = await readJson(request);
  if (!body || typeof body.question !== "string") return invalid("Send a question.");

  try {
    const patient = await getPatient(ctx, id);
    if (!patient) return notFoundError("Patient not found.");
    const result = await sendQuestion(ctx, patient, { sessionId: body.session_id || null, question: body.question });
    if (result.error) {
      if (result.status === 422) return invalid(result.error.message);
      if (result.status === 404) return notFoundError(result.error.message);
      return jsonError(result.status ?? 500, result.error.code, result.error.message);
    }
    return NextResponse.json({
      session_id: result.session.id,
      answer_parts: result.message.answer_parts,
      citations: result.message.citations,
      retrieved: result.retrieved,
      reused: result.reused,
    });
  } catch (error) {
    console.error(`[api/patients/id/chat] ${error.message}`);
    return serverError();
  }
}
