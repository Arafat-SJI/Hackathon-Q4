import { NextResponse } from "next/server";
import { getApiContext } from "@/lib/api/context";
import { invalid, jsonError, notFoundError, readJson, serverError } from "@/lib/api/http";
import { createFollowUp, followUpJson, listPatientFollowUps } from "@/lib/db/follow-ups";
import { getPatient } from "@/lib/db/patients";
import { validateFollowUpInput } from "@/lib/db/validation";

// GET /api/patients/[id]/follow-ups?filter=open|soon|completed
export async function GET(request, { params }) {
  const { ctx, response } = await getApiContext();
  if (response) return response;

  const { id } = await params;
  try {
    const patient = await getPatient(ctx, id);
    if (!patient) return notFoundError("Patient not found.");
    return NextResponse.json(
      await listPatientFollowUps(ctx, patient.id, { filter: request.nextUrl.searchParams.get("filter") ?? "open" }),
    );
  } catch (error) {
    console.error(`[api/patients/id/follow-ups] ${error.message}`);
    return serverError();
  }
}

// POST /api/patients/[id]/follow-ups { description, due_date?, priority?, owner_id? }
export async function POST(request, { params }) {
  const { ctx, response } = await getApiContext();
  if (response) return response;

  const { id } = await params;
  const body = await readJson(request);
  if (!body) return invalid("Request body must be valid JSON.");
  const { value, errors } = validateFollowUpInput(body);
  if (Object.keys(errors).length) return invalid("Please fix the highlighted fields.", errors);

  try {
    const patient = await getPatient(ctx, id);
    if (!patient) return notFoundError("Patient not found.");
    if (patient.archived) return jsonError(409, "archived", "Restore this patient before adding follow-ups.");
    const result = await createFollowUp(ctx, patient, value);
    if (result.error) {
      if (result.status === 422) return invalid(result.error.message, result.error.fields);
      return serverError(result.error.message);
    }
    return NextResponse.json({ item: followUpJson(result.item, ctx) }, { status: 201 });
  } catch (error) {
    console.error(`[api/patients/id/follow-ups] ${error.message}`);
    return serverError();
  }
}
