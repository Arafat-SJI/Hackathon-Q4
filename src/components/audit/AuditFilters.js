"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

const SELECT_CLASS =
  "w-full min-h-10 px-3 py-1.5 rounded border border-light-outline-strong bg-light-surface text-body-md";

/** Audit filters (patient, staff, action type, date range); changing one resets to page 1. */
export default function AuditFilters({ filters, options }) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();

  function set(key, value) {
    const next = new URLSearchParams(search.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const fields = [
    { key: "patient_id", label: "Patient", value: filters.patientId, options: [{ value: "", label: "All patients" }, ...options.patients] },
    { key: "actor_id", label: "Staff member", value: filters.actorId, options: [{ value: "", label: "All staff" }, ...options.staff] },
    { key: "action", label: "Action type", value: filters.action, options: [{ value: "", label: "All actions" }, ...options.actions] },
    {
      key: "range",
      label: "Date range",
      value: filters.range === "30d" ? "" : filters.range,
      options: [
        { value: "today", label: "Last 24 hours" },
        { value: "7d", label: "Last 7 days" },
        { value: "", label: "Last 30 days" },
        { value: "all", label: "All time" },
      ],
    },
  ];

  return (
    <section
      aria-label="Audit filters"
      className="bg-light-surface border border-light-outline rounded-lg p-gutter-md shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-sm"
    >
      {fields.map((f) => (
        <label key={f.key} className="flex flex-col gap-1">
          <span className="text-label-sm text-light-on-surface-subtle">{f.label}</span>
          <select value={f.value} onChange={(e) => set(f.key, e.target.value)} className={SELECT_CLASS}>
            {f.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      ))}
    </section>
  );
}
