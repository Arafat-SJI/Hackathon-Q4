import { NextResponse } from "next/server";
import { getApiContext } from "@/lib/api/context";
import { notFoundError, serverError } from "@/lib/api/http";
import { endChatSession, getChatSession } from "@/lib/db/chat";

// POST /api/chat/sessions/[sessionId]/end: sets ended_at (idempotent).
export async function POST(_request, { params }) {
  const { ctx, response } = await getApiContext();
  if (response) return response;

  const { sessionId } = await params;
  try {
    const session = await getChatSession(ctx, sessionId);
    if (!session) return notFoundError("Session not found.");
    const result = await endChatSession(ctx, session);
    if (result.error) return serverError(result.error.message);
    return NextResponse.json({ session: result.session });
  } catch (error) {
    console.error(`[api/chat/sessions/id/end] ${error.message}`);
    return serverError();
  }
}
