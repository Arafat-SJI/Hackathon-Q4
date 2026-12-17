import { NextResponse } from "next/server";
import { getApiContext } from "@/lib/api/context";
import { invalid, readJson, serverError } from "@/lib/api/http";
import { createPatient, listPatients } from "@/lib/db/patients";
import { validatePatientInput } from "@/lib/db/validation";

// GET /api/patients?query=&filter=allergies,review,overdue&page=
export async function GET(request) {
  const { ctx, response } = await getApiContext();
  if (response) return response;

  const params = new URL(request.url).searchParams;
  const filters = (params.get("filter") ?? "").split(",").filter(Boolean);
  try {
    const result = await listPatients(ctx, {
      query: params.get("query") ?? "",
      filters,
      page: params.get("page") ?? 1,
    });
    return NextResponse.json(result);
  } catch (error) {
    console.error(`[api/patients] ${error.message}`);
    return serverError();
  }
}

// POST /api/patients: create a patient with an automatic patient_code.
export async function POST(request) {
  const { ctx, response } = await getApiContext();
  if (response) return response;

  const body = await readJson(request);
  if (!body) return invalid("Request body must be valid JSON.");

  const { value, errors } = validatePatientInput(body);
  if (Object.keys(errors).length) return invalid("Please fix the highlighted fields.", errors);

  try {
    const result = await createPatient(ctx, value);
    if (result.error) {
      const { code, message, fields } = result.error;
      if (code === "invalid_input") return invalid(message, fields);
      return serverError(message);
    }
    return NextResponse.json({ patient: result.patient }, { status: 201 });
  } catch (error) {
    console.error(`[api/patients] ${error.message}`);
    return serverError();
  }
}
