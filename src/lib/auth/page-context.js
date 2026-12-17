import "server-only";
import { requireProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

/**
 * Context for server pages: { supabase, user, profile, clinic }.
 * Guards the page (redirects when signed out / inactive / not onboarded) and
 * returns the cookie-bound Supabase client, so every query stays clinic-scoped via RLS.
 */
export async function getPageContext() {
  const { user, profile, clinic } = await requireProfile();
  return { supabase: await createClient(), user, profile, clinic };
}
