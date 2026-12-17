import { Suspense } from "react";
import Link from "next/link";
import { NavAuthLinks, SignedOutNavLinks } from "@/components/landing/AuthLinks";
import MobileMenu from "@/components/landing/MobileMenu";
import Icon from "@/components/ui/Icon";

const links = [
  { label: "Features", href: "#features" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Memory & Trust", href: "#trust" },
  { label: "Demo", href: "#demo-proof" },
];

/** Floating pill navigation at the top of the landing page. */
export default function LandingNav() {
  return (
    <header className="sticky top-0 z-40 px-gutter-md lg:px-gutter-xl py-gutter-md">
      <nav
        aria-label="Primary"
        className="max-w-7xl mx-auto flex items-center justify-between gap-gutter-md px-gutter-lg py-3 rounded-full bg-light-surface/80 backdrop-blur-md border border-light-outline shadow-sm"
      >
        <Link
          href="/"
          className="flex items-center gap-gutter-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
        >
          <span className="w-9 h-9 rounded bg-gradient-to-br from-primary via-cyan-accent to-accent text-on-primary flex items-center justify-center shadow-sm">
            <Icon name="brain-circuit" className="w-5 h-5" />
          </span>
          <span className="font-title text-title-md text-light-on-surface">Clinic Decision Memory</span>
        </Link>
        <div className="hidden md:flex items-center gap-1 p-1 rounded-full bg-light-surface-subtle border border-light-outline">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="px-3.5 py-1.5 rounded-full text-label-md text-light-on-surface-subtle hover:text-light-on-surface hover:bg-light-surface transition duration-state-change"
            >
              {link.label}
            </a>
          ))}
        </div>
        <div className="hidden md:flex items-center gap-gutter-sm">
          <Suspense fallback={<SignedOutNavLinks />}>
            <NavAuthLinks />
          </Suspense>
        </div>
        <MobileMenu links={links}>
          <Suspense fallback={<SignedOutNavLinks />}>
            <NavAuthLinks />
          </Suspense>
        </MobileMenu>
      </nav>
    </header>
  );
}
