"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Icon from "@/components/ui/Icon";

const FILTERS = [
  { key: "allergies", label: "Has allergies" },
  { key: "review", label: "Pending review" },
  { key: "overdue", label: "Overdue follow-ups" },
];

/** Search box and filter chips. State lives in the URL (?q=&filter=) so views are shareable. */
export default function PatientsToolbar() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [text, setText] = useState(params.get("q") ?? "");
  const timer = useRef(null);
  const active = (params.get("filter") ?? "").split(",").filter(Boolean);

  useEffect(() => () => clearTimeout(timer.current), []);

  function push(next) {
    const search = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(next)) {
      if (value) search.set(key, value);
      else search.delete(key);
    }
    search.delete("page");
    const query = search.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  }

  function onSearch(event) {
    const value = event.target.value;
    setText(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => push({ q: value.trim() }), 300);
  }

  function toggle(key) {
    const next = active.includes(key) ? active.filter((k) => k !== key) : [...active, key];
    push({ filter: next.join(",") });
  }

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-sm">
      <div className="flex-1 max-w-md relative">
        <Icon
          name="search"
          className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-light-on-surface-subtle"
        />
        <input
          type="search"
          aria-label="Search patients"
          placeholder="Search by name, ID, or phone…"
          value={text}
          onChange={onSearch}
          className="w-full min-h-11 pl-9 pr-3 py-2 rounded border border-light-outline-strong bg-light-surface text-body-md focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
        />
      </div>
      <div className="flex flex-wrap items-center gap-gutter-xs">
        {FILTERS.map(({ key, label }) => {
          const on = active.includes(key);
          return (
            <button
              key={key}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(key)}
              className={`px-3 py-2 min-h-10 rounded border text-label-md ${
                on
                  ? "border-primary bg-primary-light text-on-primary-light"
                  : "border-light-outline bg-light-surface text-light-on-surface"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
