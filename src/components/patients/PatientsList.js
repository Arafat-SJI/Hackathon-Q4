import Link from "next/link";
import PatientsToolbar from "@/components/patients/PatientsToolbar";
import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import DataTable from "@/components/ui/DataTable";

const columns = [
  {
    key: "patient",
    label: "Patient",
    cell: (p) => (
      <Link href={`/patients/${p.id}`} className="flex items-center gap-3 hover:opacity-90">
        <Avatar person={p} size="sm" />
        <div>
          <p className="font-medium text-light-on-surface">{p.name}</p>
          <p className="font-mono text-mono-sm text-light-on-surface-subtle">{p.code}</p>
        </div>
      </Link>
    ),
  },
  { key: "age", label: "Age / Sex", cell: (p) => `${p.age} / ${p.sex}`, className: "text-light-on-surface-subtle" },
  {
    key: "allergies",
    label: "Key allergies",
    cell: (p) =>
      p.allergies.length ? (
        <span className="flex flex-wrap gap-1">
          {p.allergies.map((a) => (
            <Badge key={a} tone="allergy">
              {a}
            </Badge>
          ))}
        </span>
      ) : (
        <span className="text-light-on-surface-subtle">None recorded</span>
      ),
  },
  { key: "meds", label: "Meds", cell: (p) => p.meds, className: "tabular-nums" },
  {
    key: "memory",
    label: "Memory",
    cell: (p) => (
      <>
        {p.memoryCount} items
        {p.reviewCount ? (
          <Badge size="sm" tone="warning" className="ml-1">
            {p.reviewCount} review
          </Badge>
        ) : null}
      </>
    ),
    className: "tabular-nums",
  },
  {
    key: "next",
    label: "Next follow-up",
    cell: (p) => (
      <span className={p.nextFollowUpTone === "danger" ? "text-danger font-medium" : ""}>{p.nextFollowUp}</span>
    ),
    className: "text-light-on-surface-subtle",
  },
  { key: "last", label: "Last visit", cell: (p) => p.lastVisit, className: "text-light-on-surface-subtle" },
];

function pageHref({ query, filters, page }) {
  const search = new URLSearchParams();
  if (query) search.set("q", query);
  if (filters.length) search.set("filter", filters.join(","));
  if (page > 1) search.set("page", String(page));
  const qs = search.toString();
  return qs ? `/patients?${qs}` : "/patients";
}

/** Search, filter chips and the responsive patients table (Stitch screen 08). */
export default function PatientsList({ patients, total, page, pageSize, query = "", filters = [] }) {
  const searching = Boolean(query) || filters.length > 0;
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  const first = total ? (page - 1) * pageSize + 1 : 0;
  const last = Math.min(total, page * pageSize);

  return (
    <>
      <PatientsToolbar />
      {patients.length ? (
        <DataTable columns={columns} rows={patients} variant="boxed" caption="Patients" />
      ) : (
        <div className="bg-light-surface border border-light-outline rounded-lg p-gutter-xl shadow-sm flex flex-col items-center gap-gutter-sm text-center">
          <h2 className="font-title text-title-md text-light-on-surface">
            {searching ? "No patients match your search" : "No patients yet"}
          </h2>
          <p className="text-body-md text-light-on-surface-subtle">
            {searching
              ? "Try a different name, patient ID or phone number, or clear the filters."
              : "Add your first patient to start building their memory."}
          </p>
          {searching ? (
            <Button href="/patients" variant="outline-md">
              Clear search
            </Button>
          ) : (
            <Button href="/patients/new" variant="primary-lg" icon="user-plus">
              Add patient
            </Button>
          )}
        </div>
      )}
      {total > 0 ? (
        <nav
          aria-label="Pagination"
          className="flex flex-col sm:flex-row items-center justify-between gap-gutter-sm text-body-md text-light-on-surface-subtle"
        >
          <p>
            Showing {first}–{last} of {total} patients
          </p>
          {lastPage > 1 ? (
            <div className="flex items-center gap-gutter-xs">
              {page > 1 ? (
                <Button href={pageHref({ query, filters, page: page - 1 })} variant="outline-sm">
                  Previous
                </Button>
              ) : null}
              {page < lastPage ? (
                <Button href={pageHref({ query, filters, page: page + 1 })} variant="outline-sm">
                  Next
                </Button>
              ) : null}
            </div>
          ) : null}
        </nav>
      ) : null}
    </>
  );
}
