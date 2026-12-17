import "server-only";
import { cache } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const ROLE_LABELS = {
  admin: "Clinic Admin",
  doctor: "Doctor",
  nurse: "Nurse",
};

export function roleLabel(role) {
  return ROLE_LABELS[role] ?? "Staff";
}

const PROFILE_SELECT =
  "id, clinic_id, email, full_name, role, title, avatar_url, is_active, onboarded_at, clinic:clinics(id, name, slug, timezone, settings, is_demo)";

/**
 * Returns { user, profile, clinic } for the current request.
 * - user: { id, email, metadata } or null when signed out
 * - profile: the profiles row (without the nested clinic) or null
 * - clinic: the profile's clinic or null (until onboarding)
 * Deduplicated per request with React cache().
 */
export const getCurrentProfile = cache(async () => {
  // Session checks read the clock (token expiry) and the data layer formats dates.
  // Opt out of prerendering first so nothing time-based runs while prerendering.
  await io();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) return { user: null, profile: null, clinic: null };

  const user = {
    id: claims.sub,
    email: claims.email ?? null,
    metadata: claims.user_metadata ?? {},
  };

  let { data: row } = await supabase
    .from("profiles")
    .select(PROFILE_SELECT)
    .eq("id", user.id)
    .maybeSingle();

  if (!row) {
    // Self-heal: the signup trigger should have created the profile already.
    const meta = user.metadata;
    const admin = createAdminClient();
    await admin.from("profiles").upsert(
      {
        id: user.id,
        email: user.email,
        full_name: meta.full_name || (user.email ? user.email.split("@")[0] : null),
        role: "doctor",
      },
      { onConflict: "id", ignoreDuplicates: true },
    );
    ({ data: row } = await supabase
      .from("profiles")
      .select(PROFILE_SELECT)
      .eq("id", user.id)
      .maybeSingle());
  }

  if (!row) return { user, profile: null, clinic: null };

  const { clinic, ...profile } = row;
  return { user, profile, clinic: clinic ?? null };
});

/**
 * Server guard for protected pages and layouts.
 * - signed out → /login
 * - inactive account → /access-denied?reason=inactive
 * - not onboarded → /onboarding (unless allowUnonboarded)
 */
export async function requireProfile({ allowUnonboarded = false } = {}) {
  const ctx = await getCurrentProfile();

  if (!ctx.user || !ctx.profile) redirect("/login");
  if (ctx.profile.is_active === false) redirect("/access-denied?reason=inactive");
  if (!allowUnonboarded && (!ctx.profile.onboarded_at || !ctx.profile.clinic_id)) {
    redirect("/onboarding");
  }
  return ctx;
}
