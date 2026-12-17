import { NextResponse } from "next/server";
import { getApiContext } from "@/lib/api/context";
import { invalid, jsonError, notFoundError, readJson, serverError } from "@/lib/api/http";
import { addMemory, listMemory } from "@/lib/db/memory";
import { getPatient } from "@/lib/db/patients";
import { validateMemoryInput } from "@/lib/db/validation";

// GET /api/patients/[id]/memory?category=&status=active|all|forgotten|superseded&q=
export async function GET(request, { params }) {
  const { ctx, response } = await getApiContext();
  if (response) return response;

  const { id } = await params;
  const search = request.nextUrl.searchParams;
  try {
    const patient = await getPatient(ctx, id);
    if (!patient) return notFoundError("Patient not found.");
    const result = await listMemory(ctx, patient.id, {
      status: search.get("status") ?? "active",
      category: search.get("category") ?? "",
      q: search.get("q") ?? "",
    });
    return NextResponse.json(result);
  } catch (error) {
    console.error(`[api/patients/id/memory] ${error.message}`);
    return serverError();
  }
}

// POST /api/patients/[id]/memory: manual add { category, title?, fact_text, reason? }.
export async function POST(request, { params }) {
  const { ctx, response } = await getApiContext();
  if (response) return response;

  const { id } = await params;
  const body = await readJson(request);
  if (!body) return invalid("Request body must be valid JSON.");
  const { value, errors } = validateMemoryInput(body);
  if (Object.keys(errors).length) return invalid("Please fix the highlighted fields.", errors);

  try {
    const patient = await getPatient(ctx, id);
    if (!patient) return notFoundError("Patient not found.");
    if (patient.archived) return jsonError(409, "archived", "Restore this patient before adding memory.");
    const result = await addMemory(ctx, patient, value);
    if (result.error) return serverError(result.error.message);
    return NextResponse.json({ item: { id: result.item.id, cite: `M${result.item.cite_no}` } }, { status: 201 });
  } catch (error) {
    console.error(`[api/patients/id/memory] ${error.message}`);
    return serverError();
  }
}
