import { NextResponse } from "next/server";
import { getCurrentProfile, roleLabel } from "@/lib/auth/session";
import { unauthorized } from "@/lib/api/http";

// GET /api/me → { user, profile, clinic } for the signed-in user.
export async function GET() {
  const { user, profile, clinic } = await getCurrentProfile();
  if (!user) return unauthorized();

  return NextResponse.json({
    user: { id: user.id, email: user.email },
    profile: profile ? { ...profile, role_label: roleLabel(profile.role) } : null,
    clinic,
  });
}
