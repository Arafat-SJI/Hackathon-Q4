import { NextResponse } from "next/server";
import { getApiContext } from "@/lib/api/context";
import { jsonError, readJson, serverError } from "@/lib/api/http";
import { runSessionA } from "@/lib/db/demo";

// POST /api/demo/session-a { live?: boolean } — stored extraction unless live === true.
export async function POST(request) {
  const { ctx, response } = await getApiContext();
  if (response) return response;
  const body = (await readJson(request)) ?? {};
  try {
    const result = await runSessionA(ctx, { live: body.live === true });
    if (result.error) return jsonError(result.status ?? 500, result.error.code, result.error.message);
    return NextResponse.json(result);
  } catch (error) {
    console.error(`[api/demo/session-a] ${error.message}`);
    return serverError();
  }
}
