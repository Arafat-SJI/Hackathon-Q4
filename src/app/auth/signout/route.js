import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// POST only: sign-out is a state change and must not be triggerable by a link/prefetch.
export async function POST(request) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  // 303 turns the POST into a GET on /login.
  return NextResponse.redirect(new URL("/login", request.url), { status: 303 });
}
