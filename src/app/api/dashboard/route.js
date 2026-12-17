import { NextResponse } from "next/server";
import { getApiContext } from "@/lib/api/context";
import { serverError } from "@/lib/api/http";
import { getDashboard } from "@/lib/db/dashboard";

// GET /api/dashboard: KPIs, review queue, upcoming follow-ups, recent activity.
export async function GET() {
  const { ctx, response } = await getApiContext();
  if (response) return response;
  try {
    return NextResponse.json(await getDashboard(ctx));
  } catch (error) {
    console.error(`[api/dashboard] ${error.message}`);
    return serverError();
  }
}
