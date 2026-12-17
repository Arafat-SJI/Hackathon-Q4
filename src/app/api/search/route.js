import { NextResponse } from "next/server";
import { getApiContext } from "@/lib/api/context";
import { serverError } from "@/lib/api/http";
import { searchClinic } from "@/lib/db/search";

// GET /api/search?q=&category=&patient_id= — keyword/trigram memory search grouped by patient (no AI).
export async function GET(request) {
  const { ctx, response } = await getApiContext();
  if (response) return response;

  const search = request.nextUrl.searchParams;
  try {
    const result = await searchClinic(ctx, {
      q: search.get("q") ?? "",
      category: search.get("category") ?? "",
      patientId: search.get("patient_id") ?? "",
    });
    return NextResponse.json(result);
  } catch (error) {
    console.error(`[api/search] ${error.message}`);
    return serverError();
  }
}
