import "server-only";
import { createClient } from "@supabase/supabase-js";

// Service-role client. Bypasses RLS: server code only (route handlers, server
// components, scripts). Never import this from a "use client" file and never
// expose the key. Always filter by the caller's clinic explicitly.
let cached;

export function createAdminClient() {
  if (cached) return cached;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error("Supabase admin client is not configured (missing URL or service role key).");
  }

  cached = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  return cached;
}
