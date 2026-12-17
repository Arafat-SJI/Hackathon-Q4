import { NextResponse } from "next/server";
import { getApiContext } from "@/lib/api/context";
import { jsonError, readJson, serverError } from "@/lib/api/http";
import { runSessionB } from "@/lib/db/demo";

// POST /api/demo/session-b { as_nurse?: boolean, live?: boolean } — deterministic retrieved-memory answer unless live === true.
export async function POST(request) {
  const { ctx, response } = await getApiContext();
  if (response) return response;
  const body = (await readJson(request)) ?? {};
  try {
    const result = await runSessionB(ctx, { asNurse: body.as_nurse === true, live: body.live === true });
    if (result.error) return jsonError(result.status ?? 500, result.error.code, result.error.message);
    return NextResponse.json(result);
  } catch (error) {
    console.error(`[api/demo/session-b] ${error.message}`);
    return serverError();
  }
}
