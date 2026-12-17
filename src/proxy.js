import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";

// Routes that need a signed-in user (the (app) group plus /onboarding).
const PROTECTED_PREFIXES = [
  "/dashboard",
  "/patients",
  "/follow-ups",
  "/search",
  "/audit",
  "/demo",
  "/architecture",
  "/settings",
  "/onboarding",
];

// Signed-in users have no business on these pages.
const AUTH_ONLY_ROUTES = ["/login", "/signup"];

function matchesPrefix(pathname, prefix) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export async function proxy(request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Not configured yet: let the request through untouched.
  if (!url || !anonKey) return NextResponse.next();

  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers = {}) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        for (const [name, value] of Object.entries(headers)) {
          response.headers.set(name, value);
        }
      },
    },
  });

  // Validates the session and refreshes expiring tokens (cookies set above).
  const { data } = await supabase.auth.getClaims();
  const isSignedIn = Boolean(data?.claims?.sub);
  const { pathname, search } = request.nextUrl;

  // Redirects must carry any refreshed auth cookies.
  const redirectTo = (target) => {
    const redirectResponse = NextResponse.redirect(new URL(target, request.url));
    for (const cookie of response.cookies.getAll()) {
      redirectResponse.cookies.set(cookie);
    }
    for (const header of ["cache-control", "expires", "pragma"]) {
      const value = response.headers.get(header);
      if (value) redirectResponse.headers.set(header, value);
    }
    return redirectResponse;
  };

  if (!isSignedIn && PROTECTED_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix))) {
    return redirectTo(`/login?next=${encodeURIComponent(`${pathname}${search}`)}`);
  }

  if (isSignedIn && AUTH_ONLY_ROUTES.some((route) => matchesPrefix(pathname, route))) {
    return redirectTo("/dashboard");
  }

  return response;
}

export const config = {
  matcher: [
    // Everything except static assets and image optimisation files.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
