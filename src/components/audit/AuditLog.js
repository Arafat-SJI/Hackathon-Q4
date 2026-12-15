import DataTable from "@/components/ui/DataTable";
import { auditFilters, auditRows } from "@/data/global";

const columns = [
  {
    key: "time",
    label: "Timestamp",
    className: "font-mono text-mono-sm text-light-on-surface-subtle",
  },
  { key: "staff", label: "Staff member" },
  { key: "patient", label: "Patient", className: "font-medium" },
  {
    key: "action",
    label: "Action",
    cell: (r) => <span className={`px-2.5 py-0.5 rounded-full text-label-sm ${r.actionClass}`}>{r.action}</span>,
  },
  { key: "details", label: "Details", className: "text-light-on-surface-subtle" },
];

/** Audit log filters and entries (Stitch screen 24). */
export default function AuditLog() {
  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-lg max-w-7xl w-full mx-auto flex flex-col gap-gutter-md">
      <section
        aria-label="Audit filters"
        className="bg-light-surface border border-light-outline rounded-lg p-gutter-md shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-sm"
      >
        {auditFilters.map((f) => (
          <label key={f.label} className="flex flex-col gap-1">
            <span className="text-label-sm text-light-on-surface-subtle">{f.label}</span>
            <select className="w-full min-h-10 px-3 py-1.5 rounded border border-light-outline-strong bg-light-surface text-body-md">
              {f.options.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </label>
        ))}
      </section>
      <DataTable variant="boxed" columns={columns} rows={auditRows} caption="Memory audit log" />
    </main>
  );
}
