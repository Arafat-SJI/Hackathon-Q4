import Link from "next/link";
import AuditFilters from "@/components/audit/AuditFilters";
import DataTable from "@/components/ui/DataTable";

const columns = [
  {
    key: "time",
    label: "Timestamp",
    className: "font-mono text-mono-sm text-light-on-surface-subtle",
  },
  { key: "staff", label: "Staff member" },
  {
    key: "patient",
    label: "Patient",
    className: "font-medium",
    cell: (r) =>
      r.patientId ? (
        <Link href={`/patients/${r.patientId}`} className="hover:text-primary">
          {r.patient}
        </Link>
      ) : (
        r.patient
      ),
  },
  {
    key: "action",
    label: "Action",
    cell: (r) => <span className={`px-2.5 py-0.5 rounded-full text-label-sm whitespace-nowrap ${r.actionClass}`}>{r.action}</span>,
  },
  {
    key: "details",
    label: "Details",
    className: "text-light-on-surface-subtle",
    cell: (r) =>
      r.href ? (
        <Link href={r.href} className="hover:text-primary hover:underline">
          {r.details}
        </Link>
      ) : (
        r.details
      ),
  },
];

const PAGER = "px-3 py-1.5 rounded border border-light-outline bg-light-surface text-label-md";

/** Audit log filters and entries (Stitch screen 24). `log` from listAudit(); `pageHref(page)` builds pager links. */
export default function AuditLog({ log, filters, pageHref }) {
  const first = log.total ? (log.page - 1) * log.pageSize + 1 : 0;
  const last = Math.min(log.total, log.page * log.pageSize);
  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-lg max-w-7xl w-full mx-auto flex flex-col gap-gutter-md">
      <AuditFilters filters={filters} options={log.options} />
      {log.rows.length ? (
        <DataTable variant="boxed" columns={columns} rows={log.rows} caption="Memory audit log" />
      ) : (
        <section className="bg-light-surface border border-light-outline rounded-lg p-gutter-lg shadow-sm">
          <p className="text-body-md text-light-on-surface-subtle">No audit entries match these filters.</p>
        </section>
      )}
      <nav aria-label="Audit pages" className="flex flex-wrap items-center justify-between gap-gutter-sm text-caption text-light-on-surface-subtle">
        <span>
          {log.rows.length ? `Showing ${first}–${last} of ${log.total} entries` : `${log.total} entries`}
        </span>
        <span className="flex items-center gap-2">
          {log.page > 1 ? (
            <Link href={pageHref(log.page - 1)} className={`${PAGER} text-light-on-surface hover:border-primary`}>
              Previous
            </Link>
          ) : (
            <span className={`${PAGER} opacity-50`}>Previous</span>
          )}
          <span className="tabular-nums">
            Page {log.page} of {log.pages}
          </span>
          {log.page < log.pages ? (
            <Link href={pageHref(log.page + 1)} className={`${PAGER} text-light-on-surface hover:border-primary`}>
              Next
            </Link>
          ) : (
            <span className={`${PAGER} opacity-50`}>Next</span>
          )}
        </span>
      </nav>
    </main>
  );
}
