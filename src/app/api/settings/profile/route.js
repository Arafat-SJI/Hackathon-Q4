import { NextResponse } from "next/server";
import { getApiContext } from "@/lib/api/context";
import { invalid, readJson, serverError } from "@/lib/api/http";
import { getOwnProfile, updateOwnProfile } from "@/lib/db/settings";
import { validateProfileInput } from "@/lib/db/validation";

// GET /api/settings/profile: the caller's own profile.
export async function GET() {
  const { ctx, response } = await getApiContext();
  if (response) return response;
  try {
    return NextResponse.json({ profile: await getOwnProfile(ctx) });
  } catch (error) {
    console.error(`[api/settings/profile] ${error.message}`);
    return serverError();
  }
}

// PATCH /api/settings/profile: { full_name?, title?, phone?, preferences? }
export async function PATCH(request) {
  const { ctx, response } = await getApiContext();
  if (response) return response;

  const body = await readJson(request);
  if (!body) return invalid("Request body must be valid JSON.");

  const { value, errors } = validateProfileInput(body);
  if (Object.keys(errors).length) return invalid("Please fix the highlighted fields.", errors);

  try {
    const result = await updateOwnProfile(ctx, value);
    if (result.error) return serverError(result.error.message);
    return NextResponse.json({ profile: result.profile });
  } catch (error) {
    console.error(`[api/settings/profile] ${error.message}`);
    return serverError();
  }
}
