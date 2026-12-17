import { NextResponse } from "next/server";
import { getApiContext } from "@/lib/api/context";
import { serverError } from "@/lib/api/http";
import { getArchitectureStatus } from "@/lib/db/architecture";

// GET /api/architecture/status: database reachability, clinic table counts, RLS, AI configured (yes/no), token totals.
export async function GET() {
  const { ctx, response } = await getApiContext();
  if (response) return response;
  try {
    const status = await getArchitectureStatus(ctx);
    return NextResponse.json(status, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error(`[api/architecture/status] ${error.message}`);
    return serverError();
  }
}
