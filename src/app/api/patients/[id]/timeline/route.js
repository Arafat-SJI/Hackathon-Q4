import { NextResponse } from "next/server";
import { getApiContext } from "@/lib/api/context";
import { notFoundError, serverError } from "@/lib/api/http";
import { getPatient } from "@/lib/db/patients";
import { getTimeline } from "@/lib/db/timeline";

// GET /api/patients/[id]/timeline?changes=0 to hide memory changes.
export async function GET(request, { params }) {
  const { ctx, response } = await getApiContext();
  if (response) return response;

  const { id } = await params;
  try {
    const patient = await getPatient(ctx, id);
    if (!patient) return notFoundError("Patient not found.");
    const blocks = await getTimeline(ctx, patient.id, { showChanges: request.nextUrl.searchParams.get("changes") !== "0" });
    return NextResponse.json({ blocks });
  } catch (error) {
    console.error(`[api/patients/id/timeline] ${error.message}`);
    return serverError();
  }
}
