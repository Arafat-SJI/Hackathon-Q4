import "server-only";
import { NextResponse } from "next/server";
import { getApiContext } from "@/lib/api/context";
import { invalid, jsonError, notFoundError, readJson, serverError } from "@/lib/api/http";
import { loadMemoryRow } from "@/lib/db/memory";

/**
 * Shared handler for POST /api/memory/[memoryId]/<action>.
 * `run(ctx, row, body)` returns { ok | unchanged } or { error, status }.
 */
export function memoryAction(label, run) {
  return async function POST(request, { params }) {
    const { ctx, response } = await getApiContext();
    if (response) return response;

    const { memoryId } = await params;
    const body = (await readJson(request)) ?? {};
    try {
      const row = await loadMemoryRow(ctx, memoryId);
      if (!row) return notFoundError("Memory item not found.");
      const result = await run(ctx, row, body);
      if (result.error) {
        if (result.status === 422) return invalid(result.error.message, result.error.fields);
        if (result.status === 409) return jsonError(409, result.error.code, result.error.message);
        return serverError(result.error.message);
      }
      return NextResponse.json({ ok: true, unchanged: Boolean(result.unchanged) });
    } catch (error) {
      console.error(`[api/memory/${label}] ${error.message}`);
      return serverError();
    }
  };
}
