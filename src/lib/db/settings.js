import "server-only";
import { logAudit } from "@/lib/audit";
import { DEFAULT_TZ, roleLabelOf } from "@/lib/db/format";

export const DEFAULT_PREFERENCES = {
  landing_page: "/dashboard",
  notify_review: true,
  notify_follow_ups: true,
  notify_conflicts: true,
};

export const DEFAULT_CLINIC_SETTINGS = {
  require_review: true,
  auto_flag_conflicts: true,
  show_allergy_banner: true,
  include_forgotten_in_audit: true,
};

/** Own profile in the shape the profile settings form renders. */
export async function getOwnProfile(ctx) {
  const { data, error } = await ctx.supabase
    .from("profiles")
    .select("id, email, full_name, role, title, phone, avatar_url, preferences")
    .eq("id", ctx.user.id)
    .single();
  if (error) throw new Error(`Could not load your profile: ${error.message}`);

  return {
    id: data.id,
    name: data.full_name ?? "",
    email: data.email ?? ctx.user.email ?? "",
    role: data.role,
    roleLabel: roleLabelOf(data.role),
    title: data.title ?? "",
    phone: data.phone ?? "",
    avatar: data.avatar_url ?? null,
    preferences: { ...DEFAULT_PREFERENCES, ...(data.preferences ?? {}) },
  };
}

/** Updates the caller's own profile. Returns { profile } | { error }. */
export async function updateOwnProfile(ctx, value) {
  const before = await getOwnProfile(ctx);
  const update = {};
  if ("full_name" in value) update.full_name = value.full_name;
  if ("title" in value) update.title = value.title;
  if ("phone" in value) update.phone = value.phone;
  if ("preferences" in value) update.preferences = { ...before.preferences, ...value.preferences };

  if (Object.keys(update).length) {
    const { error } = await ctx.supabase.from("profiles").update(update).eq("id", ctx.user.id);
    if (error) return { error: { code: "update_failed", message: "Could not save your profile. Please try again." } };

    const prior = {
      ...("full_name" in update && { full_name: before.name }),
      ...("title" in update && { title: before.title || null }),
      ...("phone" in update && { phone: before.phone || null }),
      ...("preferences" in update && { preferences: before.preferences }),
    };
    await logAudit(
      {
        clinicId: ctx.clinic.id,
        actorId: ctx.user.id,
        entityType: "profile",
        entityId: ctx.user.id,
        action: "settings.updated",
        summary: `Updated own profile (${Object.keys(update).join(", ")})`,
        before: prior,
        after: update,
      },
      ctx.supabase,
    );
  }
  return { profile: await getOwnProfile(ctx) };
}

/** Clinic details + memory settings + staff (from profiles) for the clinic settings page. */
export async function getClinicSettings(ctx) {
  const [{ data: clinic, error }, { data: staff }] = await Promise.all([
    ctx.supabase
      .from("clinics")
      .select("id, name, slug, address, phone, email, timezone, settings, is_demo")
      .eq("id", ctx.clinic.id)
      .single(),
    ctx.supabase
      .from("profiles")
      .select("id, full_name, email, role, is_active")
      .eq("clinic_id", ctx.clinic.id)
      .order("full_name"),
  ]);
  if (error) throw new Error(`Could not load clinic settings: ${error.message}`);

  return {
    clinic: {
      id: clinic.id,
      name: clinic.name,
      address: clinic.address ?? "",
      phone: clinic.phone ?? "",
      email: clinic.email ?? "",
      timezone: clinic.timezone || DEFAULT_TZ,
      settings: { ...DEFAULT_CLINIC_SETTINGS, ...(clinic.settings ?? {}), include_forgotten_in_audit: true },
      isDemo: clinic.is_demo,
    },
    staff: (staff ?? []).map((s) => ({
      id: s.id,
      name: s.full_name ?? "Unnamed",
      email: s.email ?? "",
      role: roleLabelOf(s.role),
      status: s.is_active ? "Active" : "Inactive",
    })),
    canEdit: ctx.profile.role === "admin",
  };
}

/** Admin-only. Returns { clinic } | { error, status }. */
export async function updateClinic(ctx, value) {
  if (ctx.profile.role !== "admin") {
    return { error: { code: "forbidden", message: "Only a Clinic Admin can change clinic settings." }, status: 403 };
  }

  const { clinic: before } = await getClinicSettings(ctx);
  const update = {};
  for (const key of ["name", "timezone", "address", "phone", "email"]) {
    if (key in value) update[key] = value[key];
  }
  if ("settings" in value) {
    update.settings = { ...before.settings, ...value.settings, include_forgotten_in_audit: true };
  }

  if (Object.keys(update).length) {
    const { data, error } = await ctx.supabase
      .from("clinics")
      .update(update)
      .eq("id", ctx.clinic.id)
      .select("id");
    if (error || !data?.length) {
      return { error: { code: "update_failed", message: "Could not save clinic settings. Please try again." } };
    }

    const prior = Object.fromEntries(
      Object.keys(update).map((key) => [key, key === "settings" ? before.settings : (before[key] || null)]),
    );
    await logAudit(
      {
        clinicId: ctx.clinic.id,
        actorId: ctx.user.id,
        entityType: "clinic",
        entityId: ctx.clinic.id,
        action: "settings.updated",
        summary: `Updated clinic settings (${Object.keys(update).join(", ")})`,
        before: prior,
        after: update,
      },
      ctx.supabase,
    );
  }

  const next = await getClinicSettings(ctx);
  return { clinic: next.clinic, staff: next.staff };
}
