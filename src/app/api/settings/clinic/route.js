import { NextResponse } from "next/server";
import { getApiContext } from "@/lib/api/context";
import { forbidden, invalid, readJson, serverError } from "@/lib/api/http";
import { getClinicSettings, updateClinic } from "@/lib/db/settings";
import { validateClinicInput } from "@/lib/db/validation";

// GET /api/settings/clinic: clinic details, memory settings and the staff list.
export async function GET() {
  const { ctx, response } = await getApiContext();
  if (response) return response;
  try {
    return NextResponse.json(await getClinicSettings(ctx));
  } catch (error) {
    console.error(`[api/settings/clinic] ${error.message}`);
    return serverError();
  }
}

// PATCH /api/settings/clinic (Clinic Admin only): { name?, timezone?, address?, phone?, email?, settings? }
export async function PATCH(request) {
  const { ctx, response } = await getApiContext();
  if (response) return response;
  if (ctx.profile.role !== "admin") return forbidden("Only a Clinic Admin can change clinic settings.");

  const body = await readJson(request);
  if (!body) return invalid("Request body must be valid JSON.");

  const { value, errors } = validateClinicInput(body);
  if (Object.keys(errors).length) return invalid("Please fix the highlighted fields.", errors);

  try {
    const result = await updateClinic(ctx, value);
    if (result.error) {
      return result.status === 403 ? forbidden(result.error.message) : serverError(result.error.message);
    }
    return NextResponse.json({ clinic: result.clinic, staff: result.staff });
  } catch (error) {
    console.error(`[api/settings/clinic] ${error.message}`);
    return serverError();
  }
}
