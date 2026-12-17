"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "@/components/ui/Icon";
import { isActive, mobileNav, moreNav } from "@/data/navigation";

const ITEM = "flex flex-col items-center justify-center min-w-11 min-h-11";

/**
 * Bottom dock shown only on mobile. "More" opens a small sheet with the
 * destinations that do not fit in the dock (Audit, Demo, Architecture, Settings).
 */
export default function MobileBottomNav() {
  const pathname = usePathname();
  // The sheet belongs to the page it was opened on, so navigating closes it.
  const [openOn, setOpenOn] = useState(null);
  const open = openOn === pathname;

  const moreActive = moreNav.some((item) => isActive(item, pathname));

  return (
    <>
      {open ? (
        <div
          id="more-sheet"
          className="md:hidden fixed bottom-16 left-2 right-2 z-40 bg-light-surface border border-light-outline rounded-lg shadow-lg p-gutter-sm flex flex-col"
        >
          {moreNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-gutter-sm px-3 py-2.5 min-h-11 rounded text-label-lg text-light-on-surface hover:bg-light-surface-subtle"
            >
              <Icon name={item.icon} className="w-4 h-4 text-light-on-surface-subtle" />
              {item.label}
            </Link>
          ))}
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="w-full flex items-center gap-gutter-sm px-3 py-2.5 min-h-11 rounded text-label-lg text-light-on-surface-subtle hover:bg-light-surface-subtle"
            >
              <Icon name="log-out" className="w-4 h-4" />
              Sign out
            </button>
          </form>
        </div>
      ) : null}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-light-surface/95 backdrop-blur-md border-t border-light-outline px-2 py-1.5 flex items-center justify-around"
      >
        {mobileNav.map((item) => {
          const active = isActive(item, pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`${ITEM} ${active ? "text-primary" : "text-light-on-surface-subtle"}`}
            >
              <Icon name={item.icon} className="w-5 h-5" />
              <span className="text-label-sm">{item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          aria-expanded={open}
          aria-controls="more-sheet"
          onClick={() => setOpenOn(open ? null : pathname)}
          className={`${ITEM} ${moreActive || open ? "text-primary" : "text-light-on-surface-subtle"}`}
        >
          <Icon name="more-horizontal" className="w-5 h-5" />
          <span className="text-label-sm">More</span>
        </button>
      </nav>
    </>
  );
}
