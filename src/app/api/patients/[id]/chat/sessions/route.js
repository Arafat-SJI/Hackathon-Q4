import { NextResponse } from "next/server";
import { getApiContext } from "@/lib/api/context";
import { notFoundError, readJson, serverError } from "@/lib/api/http";
import { createChatSession, listSessions } from "@/lib/db/chat";
import { getPatient } from "@/lib/db/patients";

// GET /api/patients/[id]/chat/sessions: saved sessions, newest first.
export async function GET(_request, { params }) {
  const { ctx, response } = await getApiContext();
  if (response) return response;

  const { id } = await params;
  try {
    const patient = await getPatient(ctx, id);
    if (!patient) return notFoundError("Patient not found.");
    return NextResponse.json({ sessions: await listSessions(ctx, patient.id) });
  } catch (error) {
    console.error(`[api/patients/id/chat/sessions] ${error.message}`);
    return serverError();
  }
}

// POST /api/patients/[id]/chat/sessions { title?, session_label? }: new session (no AI call).
export async function POST(request, { params }) {
  const { ctx, response } = await getApiContext();
  if (response) return response;

  const { id } = await params;
  const body = (await readJson(request)) ?? {};
  try {
    const patient = await getPatient(ctx, id);
    if (!patient) return notFoundError("Patient not found.");
    const result = await createChatSession(ctx, patient, { title: body.title, session_label: body.session_label });
    if (result.error) return serverError(result.error.message);
    return NextResponse.json({ session: result.session }, { status: 201 });
  } catch (error) {
    console.error(`[api/patients/id/chat/sessions] ${error.message}`);
    return serverError();
  }
}
