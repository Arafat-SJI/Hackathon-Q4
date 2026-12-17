import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentProfile } from "@/lib/auth/session";
import { buildSamplePatientRows } from "@/lib/seed/sample-patients.mjs";
import { forbidden, invalid, jsonError, unauthorized } from "@/lib/api/http";

const ROLES = ["admin", "doctor", "nurse"];
const DEFAULT_SETTINGS = {
  require_review: true,
  show_allergy_banner: true,
  include_forgotten_in_audit: true,
};

function slugify(name) {
  const base = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return `${base || "clinic"}-${Math.random().toString(36).slice(2, 6)}`;
}

function readSettings(input) {
  const source = input && typeof input === "object" ? input : {};
  return {
    require_review:
      typeof source.require_review === "boolean" ? source.require_review : DEFAULT_SETTINGS.require_review,
    show_allergy_banner:
      typeof source.show_allergy_banner === "boolean"
        ? source.show_allergy_banner
        : DEFAULT_SETTINGS.show_allergy_banner,
    // Always on: forgotten items stay visible for accountability.
    include_forgotten_in_audit: true,
  };
}

// POST /api/onboarding
// body: { full_name, role, clinic_name, settings, load_samples }
// → { redirect: "/dashboard", clinic_id }
export async function POST(request) {
  // Identify the caller from the session cookie (never from the request body).
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const authUser = userData?.user;
  if (!authUser) return unauthorized();

  let body;
  try {
    body = await request.json();
  } catch {
    return invalid("Request body must be valid JSON.");
  }

  const fullName = typeof body?.full_name === "string" ? body.full_name.trim() : "";
  const clinicName = typeof body?.clinic_name === "string" ? body.clinic_name.trim() : "";
  const role = typeof body?.role === "string" ? body.role : "";
  if (fullName.length < 2 || fullName.length > 120) return invalid("Full name must be 2–120 characters.");
  if (clinicName.length < 2 || clinicName.length > 120) return invalid("Clinic name must be 2–120 characters.");
  if (!ROLES.includes(role)) return invalid("Role must be admin, doctor or nurse.");
  const settings = readSettings(body?.settings);
  const loadSamples = body?.load_samples === true;

  const { profile } = await getCurrentProfile();
  if (!profile) return jsonError(404, "profile_not_found", "Your profile could not be found.");
  if (profile.is_active === false) return forbidden("This account is deactivated.");
  if (profile.onboarded_at && profile.clinic_id) {
    return jsonError(
      409,
      "already_onboarded",
      "Your workspace is already set up. Update your profile or clinic from Settings."
    );
  }

  const admin = createAdminClient();
  let clinicId = profile.clinic_id;
  let assignedRole = role;

  if (clinicId) {
    // Pre-attached before first onboarding: never allow self-promotion to admin.
    if (assignedRole === "admin" && profile.role !== "admin") {
      assignedRole = profile.role || "doctor";
    }
    const { data: existing } = await admin
      .from("clinics")
      .select("id, created_by, settings")
      .eq("id", clinicId)
      .single();
    if (existing && (profile.role === "admin" || existing.created_by === authUser.id)) {
      await admin
        .from("clinics")
        .update({ settings: { ...(existing.settings ?? {}), ...settings } })
        .eq("id", clinicId);
    }
  } else {
    // Attach to the shared demo workspace when the name matches; otherwise create a clinic.
    // (Joining a real clinic requires an invite, which is out of scope for now.)
    const { data: demoClinic } = await admin
      .from("clinics")
      .select("id")
      .eq("is_demo", true)
      .ilike("name", clinicName.replace(/[%_]/g, "\\$&"))
      .limit(1)
      .maybeSingle();

    if (demoClinic) {
      clinicId = demoClinic.id;
      // Never grant Clinic Admin when joining an existing demo workspace.
      if (assignedRole === "admin") assignedRole = "doctor";
    } else {
      const { data: created, error: createError } = await admin
        .from("clinics")
        .insert({
          name: clinicName,
          slug: slugify(clinicName),
          settings,
          created_by: authUser.id,
        })
        .select("id")
        .single();
      if (createError || !created) {
        return jsonError(500, "clinic_create_failed", "Could not create your clinic. Please try again.");
      }
      clinicId = created.id;
    }
  }

  const { error: profileError } = await admin
    .from("profiles")
    .update({
      full_name: fullName,
      role: assignedRole,
      clinic_id: clinicId,
      onboarded_at: new Date().toISOString(),
    })
    .eq("id", authUser.id);
  if (profileError) {
    return jsonError(500, "profile_update_failed", "Could not save your profile. Please try again.");
  }

  let samplesLoaded = false;
  if (loadSamples) {
    const rows = buildSamplePatientRows({
      clinicId,
      createdBy: authUser.id,
      doctorId: assignedRole === "doctor" ? authUser.id : null,
      nurseId: assignedRole === "nurse" ? authUser.id : null,
    });
    const { error: sampleError } = await admin
      .from("patients")
      .upsert(rows, { onConflict: "clinic_id,patient_code", ignoreDuplicates: true });
    // Setup is already saved; a sample-data failure must not block the user.
    samplesLoaded = !sampleError;
  }

  return NextResponse.json({
    redirect: "/dashboard",
    clinic_id: clinicId,
    samples_loaded: samplesLoaded,
  });
}
