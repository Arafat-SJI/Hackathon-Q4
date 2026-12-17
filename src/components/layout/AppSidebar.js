"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "@/components/ui/Icon";
import { isActive, sidebarNav } from "@/data/navigation";

const ITEM = "flex items-center gap-gutter-sm px-3 py-2.5 min-h-11 rounded";
const ACTIVE = "bg-gradient-to-r from-primary to-accent text-on-primary shadow-sm";
const IDLE = "text-light-on-surface-subtle hover:bg-light-surface-subtle hover:text-light-on-surface";

/**
 * Left navigation. Full sidebar from lg, collapsed icon rail on md (tablet),
 * hidden on mobile where MobileBottomNav takes over.
 */
export default function AppSidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden md:flex md:w-20 lg:w-64 shrink-0 flex-col justify-between bg-light-surface/85 backdrop-blur-md border-r border-light-outline p-gutter-sm lg:p-gutter-md sticky top-0 h-screen self-start overflow-y-auto">
      <div className="flex flex-col gap-gutter-lg">
        <Link href="/dashboard" className="flex items-center gap-gutter-sm px-2 py-1.5">
          <span className="w-9 h-9 shrink-0 rounded bg-gradient-to-br from-primary via-cyan-accent to-accent text-on-primary flex items-center justify-center shadow-sm">
            <Icon name="brain-circuit" className="w-5 h-5" />
          </span>
          <span className="hidden lg:block font-title text-title-md text-light-on-surface leading-tight">
            Clinic Decision Memory
          </span>
        </Link>
        <nav aria-label="Main navigation" className="flex flex-col gap-1">
          {sidebarNav.map((item) => {
            const active = isActive(item, pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                aria-current={active ? "page" : undefined}
                className={`${ITEM} max-lg:justify-center ${active ? ACTIVE : IDLE}`}
              >
                <Icon name={item.icon} className="w-4 h-4 shrink-0" />
                <span className="hidden lg:inline text-label-lg">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
      <div className="flex flex-col gap-gutter-sm pt-gutter-md border-t border-light-outline">
        <p className="hidden lg:block text-caption text-light-on-surface-subtle">
          Decision-support &amp; memory aid only. Not for diagnosis or prescribing.
        </p>
        <form action="/auth/signout" method="post">
          <button
            type="submit"
            title="Sign out"
            className="w-full flex items-center gap-gutter-sm px-3 py-2 min-h-11 rounded max-lg:justify-center text-light-on-surface-subtle hover:bg-light-surface-subtle hover:text-light-on-surface"
          >
            <Icon name="log-out" className="w-4 h-4 shrink-0" />
            <span className="hidden lg:inline text-label-md">Sign out</span>
          </button>
        </form>
      </div>
    </aside>
  );
}
