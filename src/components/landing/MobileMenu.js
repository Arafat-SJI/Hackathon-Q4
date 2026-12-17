"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "@/components/ui/Icon";

/** Mobile menu button for the landing nav; `children` holds the auth links. */
export default function MobileMenu({ links, children }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (e.type === "keydown" ? e.key === "Escape" : !ref.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div ref={ref} className="md:hidden relative">
      <button
        type="button"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="landing-mobile-menu"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center justify-center w-11 h-11 rounded border border-light-outline text-light-on-surface"
      >
        <Icon name="menu" className="w-5 h-5" />
      </button>
      {open ? (
        <div
          id="landing-mobile-menu"
          className="absolute right-0 top-full mt-2 w-64 p-gutter-sm rounded-lg bg-light-surface border border-light-outline shadow-lg flex flex-col gap-1"
        >
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="px-3 py-2 rounded text-label-md text-light-on-surface-subtle hover:text-light-on-surface hover:bg-light-surface-subtle"
            >
              {link.label}
            </a>
          ))}
          <div className="flex flex-col gap-1 pt-2 mt-1 border-t border-light-outline">{children}</div>
        </div>
      ) : null}
    </div>
  );
}
