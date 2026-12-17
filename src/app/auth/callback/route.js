import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Email confirmation and password recovery links land here.
// Supports the PKCE `code` flow and the `token_hash` + `type` flow.
export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const rawNext = searchParams.get("next") ?? "/dashboard";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/dashboard";

  const supabase = await createClient();
  let failed = true;

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    failed = Boolean(error);
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    failed = Boolean(error);
  }

  if (failed) return NextResponse.redirect(`${origin}/login?error=callback`);
  return NextResponse.redirect(`${origin}${next}`);
}
