import Link from "next/link";
import Icon from "@/components/ui/Icon";
import { getCurrentProfile } from "@/lib/auth/session";

const SIGN_IN = "px-4 py-2 rounded text-label-lg text-light-on-surface hover:bg-light-surface-subtle transition duration-state-change";
const PRIMARY =
  "inline-flex items-center gap-gutter-xs px-4 py-2 rounded bg-primary text-on-primary text-label-lg shadow-sm hover:opacity-95 transition duration-state-change";
const HERO =
  "inline-flex items-center justify-center gap-gutter-sm px-6 py-3.5 min-h-[48px] rounded bg-primary text-on-primary text-label-lg shadow-lg hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-accent";

/** Where a signed-in visitor should land: the dashboard, or onboarding when unfinished. */
async function appHref() {
  const { user, profile } = await getCurrentProfile();
  if (!user) return null;
  return profile?.onboarded_at && profile?.clinic_id ? "/dashboard" : "/onboarding";
}

export function SignedOutNavLinks() {
  return (
    <>
      <Link href="/login" className={SIGN_IN}>
        Sign in
      </Link>
      <Link href="/signup" className={PRIMARY}>
        <span>Get started</span>
        <Icon name="arrow-right" className="w-4 h-4" />
      </Link>
    </>
  );
}

/** Top-right nav links: Sign in / Get started, or Open dashboard when signed in. */
export async function NavAuthLinks() {
  const href = await appHref();
  if (!href) return <SignedOutNavLinks />;
  return (
    <Link href={href} className={PRIMARY}>
      <span>{href === "/dashboard" ? "Open dashboard" : "Finish setup"}</span>
      <Icon name="arrow-right" className="w-4 h-4" />
    </Link>
  );
}

export function HeroCtaLink({ href = "/login?next=/dashboard" }) {
  return (
    <Link href={href} className={HERO}>
      <span>Open the app</span>
      <Icon name="arrow-right" className="w-4 h-4" />
    </Link>
  );
}

/** Hero primary CTA: straight to the app when signed in, otherwise via sign-in. */
export async function HeroCta() {
  const href = await appHref();
  return <HeroCtaLink href={href ?? "/login?next=/dashboard"} />;
}
