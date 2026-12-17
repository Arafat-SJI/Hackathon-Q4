import { NextResponse } from "next/server";
import { getApiContext } from "@/lib/api/context";
import { invalid, jsonError, notFoundError, readJson, serverError } from "@/lib/api/http";
import { editMemory, getMemoryDetail, loadMemoryRow } from "@/lib/db/memory";
import { validateMemoryInput } from "@/lib/db/validation";

// GET /api/memory/[memoryId]: detail with source quote, revisions and "used in" answers.
export async function GET(_request, { params }) {
  const { ctx, response } = await getApiContext();
  if (response) return response;

  const { memoryId } = await params;
  try {
    const row = await loadMemoryRow(ctx, memoryId);
    if (!row) return notFoundError("Memory item not found.");
    return NextResponse.json({ item: await getMemoryDetail(ctx, row) });
  } catch (error) {
    console.error(`[api/memory/id] ${error.message}`);
    return serverError();
  }
}

// PATCH /api/memory/[memoryId]: { fact_text?, category?, title?, reason } (reason required).
export async function PATCH(request, { params }) {
  const { ctx, response } = await getApiContext();
  if (response) return response;

  const { memoryId } = await params;
  const body = await readJson(request);
  if (!body) return invalid("Request body must be valid JSON.");
  const { value, errors } = validateMemoryInput(body, { partial: true });
  if (Object.keys(errors).length) return invalid("Please fix the highlighted fields.", errors);

  try {
    const row = await loadMemoryRow(ctx, memoryId);
    if (!row) return notFoundError("Memory item not found.");
    const result = await editMemory(ctx, row, value);
    if (result.error) {
      if (result.status === 409) return jsonError(409, result.error.code, result.error.message);
      return serverError(result.error.message);
    }
    return NextResponse.json({ ok: true, unchanged: Boolean(result.unchanged) });
  } catch (error) {
    console.error(`[api/memory/id] ${error.message}`);
    return serverError();
  }
}
