import { NextResponse } from "next/server";
import { getApiContext } from "@/lib/api/context";
import { serverError } from "@/lib/api/http";
import { listClinicFollowUps } from "@/lib/db/follow-ups";

// GET /api/follow-ups?status=open|overdue|soon|completed|all&owner=<uuid>|me&range=all|today|week|overdue
export async function GET(request) {
  const { ctx, response } = await getApiContext();
  if (response) return response;

  const search = request.nextUrl.searchParams;
  try {
    const result = await listClinicFollowUps(ctx, {
      status: search.get("status") ?? "open",
      owner: search.get("owner") ?? "",
      range: search.get("range") ?? "all",
    });
    return NextResponse.json(result);
  } catch (error) {
    console.error(`[api/follow-ups] ${error.message}`);
    return serverError();
  }
}
