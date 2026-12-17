import { NextResponse } from "next/server";
import { getApiContext } from "@/lib/api/context";
import { notFoundError, serverError } from "@/lib/api/http";
import { getChatSession, getSavedSession } from "@/lib/db/chat";

// GET /api/chat/sessions/[sessionId]: session + question/answer exchanges with citations.
export async function GET(_request, { params }) {
  const { ctx, response } = await getApiContext();
  if (response) return response;

  const { sessionId } = await params;
  try {
    const session = await getChatSession(ctx, sessionId);
    if (!session) return notFoundError("Session not found.");
    return NextResponse.json({ session: await getSavedSession(ctx, session, session.patient_id) });
  } catch (error) {
    console.error(`[api/chat/sessions/id] ${error.message}`);
    return serverError();
  }
}
