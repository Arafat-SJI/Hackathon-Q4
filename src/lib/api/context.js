import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth/session";
import { forbidden, unauthorized } from "@/lib/api/http";

/**
 * Resolves the signed-in, onboarded caller for a route handler.
 * Returns { ctx } on success or { response } (401/403 JSON) to return as-is.
 * ctx.supabase is the cookie client, so every query is clinic-scoped by RLS.
 */
export async function getApiContext() {
  const { user, profile, clinic } = await getCurrentProfile();
  if (!user) return { response: unauthorized() };
  if (!profile || profile.is_active === false) return { response: forbidden("This account is not active.") };
  if (!profile.clinic_id || !clinic) {
    return { response: forbidden("Finish onboarding before using this endpoint.") };
  }
  const supabase = await createClient();
  return { ctx: { supabase, user, profile, clinic } };
}
