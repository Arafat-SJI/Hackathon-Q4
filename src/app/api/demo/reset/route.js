import { NextResponse } from "next/server";
import { getApiContext } from "@/lib/api/context";
import { jsonError, serverError } from "@/lib/api/http";
import { resetDemo } from "@/lib/db/demo";

// POST /api/demo/reset: Ayesha Rahman back to the pre-demo baseline (demo rows in the caller's clinic only).
export async function POST() {
  const { ctx, response } = await getApiContext();
  if (response) return response;
  try {
    const result = await resetDemo(ctx);
    if (result.error) return jsonError(result.status, result.error.code, result.error.message);
    return NextResponse.json(result);
  } catch (error) {
    console.error(`[api/demo/reset] ${error.message}`);
    return serverError();
  }
}
