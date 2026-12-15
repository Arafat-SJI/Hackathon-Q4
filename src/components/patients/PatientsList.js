import Link from "next/link";
import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";
import DataTable from "@/components/ui/DataTable";
import Icon from "@/components/ui/Icon";
import { patients } from "@/data/patients";

const filters = ["Has allergies", "Pending review", "Overdue follow-ups"];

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

/** Search, filter chips and the responsive patients table (Stitch screen 08). */
export default function PatientsList() {
  return (
    <>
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
            className="w-full min-h-11 pl-9 pr-3 py-2 rounded border border-light-outline-strong bg-light-surface text-body-md focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-gutter-xs">
          {filters.map((label) => (
            <button
              key={label}
              type="button"
              className="px-3 py-2 min-h-10 rounded border border-light-outline bg-light-surface text-label-md text-light-on-surface"
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <DataTable columns={columns} rows={patients} variant="boxed" caption="Patients" />
    </>
  );
}
