import { NextResponse } from "next/server";

// Consistent JSON error shape for route handlers: { error: { code, message, fields? } }.
export function jsonError(status, code, message, fields) {
  const error = fields ? { code, message, fields } : { code, message };
  return NextResponse.json({ error }, { status });
}

export const unauthorized = () => jsonError(401, "unauthorized", "Sign in to continue.");
export const forbidden = (message = "You do not have access to this resource.") =>
  jsonError(403, "forbidden", message);
export const notFoundError = (message = "Not found.") => jsonError(404, "not_found", message);
/** 422. `fields` maps input names to messages for per-field display. */
export const invalid = (message, fields) => jsonError(422, "invalid_input", message, fields);
export const serverError = (message = "Something went wrong. Please try again.") =>
  jsonError(500, "server_error", message);

/** Reads a JSON body; returns null when it is missing or malformed. */
export async function readJson(request) {
  try {
    const body = await request.json();
    return body && typeof body === "object" ? body : null;
  } catch {
    return null;
  }
}
