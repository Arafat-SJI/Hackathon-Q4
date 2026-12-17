import { NextResponse } from "next/server";
import { getApiContext } from "@/lib/api/context";
import { invalid, notFoundError, readJson, serverError } from "@/lib/api/http";
import { getPatient, getPatientOverview, setPatientArchived, updatePatient } from "@/lib/db/patients";
import { parseEmergencyContact, validatePatientInput } from "@/lib/db/validation";

// GET /api/patients/[id]: patient + overview summary.
export async function GET(_request, { params }) {
  const { ctx, response } = await getApiContext();
  if (response) return response;

  const { id } = await params;
  try {
    const patient = await getPatient(ctx, id);
    if (!patient) return notFoundError("Patient not found.");
    const overview = await getPatientOverview(ctx, patient);
    return NextResponse.json({ patient, overview });
  } catch (error) {
    console.error(`[api/patients/id] ${error.message}`);
    return serverError();
  }
}

// PATCH /api/patients/[id]: edit fields, or { archived: boolean } to archive/restore.
// The edit form's single "emergency_contact" text is split into name/relation/phone.
export async function PATCH(request, { params }) {
  const { ctx, response } = await getApiContext();
  if (response) return response;

  const { id } = await params;
  const body = await readJson(request);
  if (!body) return invalid("Request body must be valid JSON.");

  try {
    const existing = await getPatient(ctx, id);
    if (!existing) return notFoundError("Patient not found.");

    if (typeof body.archived === "boolean" && Object.keys(body).length === 1) {
      const result = await setPatientArchived(ctx, existing.id, body.archived);
      if (result.error) return notFoundError(result.error.message);
      return NextResponse.json({ patient: result.patient });
    }

    const input = { ...body };
    if (typeof input.emergency_contact === "string") {
      const parsed = parseEmergencyContact(input.emergency_contact);
      input.emergency_contact_name = parsed.name ?? "";
      input.emergency_contact_relation = parsed.relation ?? "";
      input.emergency_contact_phone = parsed.phone ?? "";
      delete input.emergency_contact;
    }

    const { value, errors } = validatePatientInput(input, { partial: true });
    if (Object.keys(errors).length) return invalid("Please fix the highlighted fields.", errors);

    const result = await updatePatient(ctx, existing.id, value);
    if (result.error) {
      if (result.status === 404) return notFoundError(result.error.message);
      if (result.error.code === "invalid_input") return invalid(result.error.message, result.error.fields);
      return serverError(result.error.message);
    }
    return NextResponse.json({ patient: result.patient, changed: result.changed });
  } catch (error) {
    console.error(`[api/patients/id] ${error.message}`);
    return serverError();
  }
}
