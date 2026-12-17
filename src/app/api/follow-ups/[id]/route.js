import { NextResponse } from "next/server";
import { getApiContext } from "@/lib/api/context";
import { invalid, jsonError, notFoundError, readJson, serverError } from "@/lib/api/http";
import { followUpJson, loadFollowUp, updateFollowUp } from "@/lib/db/follow-ups";
import { validateFollowUpInput } from "@/lib/db/validation";

const ACTIONS = ["complete", "reopen", "cancel", "update"];

// PATCH /api/follow-ups/[id] { action: complete|reopen|cancel|update, description?, due_date?, priority?, owner_id?, reason? }
export async function PATCH(request, { params }) {
  const { ctx, response } = await getApiContext();
  if (response) return response;

  const { id } = await params;
  const body = await readJson(request);
  if (!body) return invalid("Request body must be valid JSON.");
  const action = body.action ?? "update";
  if (!ACTIONS.includes(action)) return invalid("Unknown action.");
  const { value, errors } = validateFollowUpInput(body, { partial: true });
  if (Object.keys(errors).length) return invalid("Please fix the highlighted fields.", errors);

  try {
    const row = await loadFollowUp(ctx, id);
    if (!row) return notFoundError("Follow-up not found.");
    const result = await updateFollowUp(ctx, row, action, value);
    if (result.error) {
      if (result.status === 422) return invalid(result.error.message, result.error.fields);
      if (result.status === 409) return jsonError(409, result.error.code, result.error.message);
      return serverError(result.error.message);
    }
    return NextResponse.json({ ok: true, unchanged: Boolean(result.unchanged), item: result.item ? followUpJson(result.item, ctx) : null });
  } catch (error) {
    console.error(`[api/follow-ups/id] ${error.message}`);
    return serverError();
  }
}
