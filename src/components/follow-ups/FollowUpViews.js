import Image from "next/image";
import Link from "next/link";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import DataTable from "@/components/ui/DataTable";
import { clinicFollowUps, followUpKpis, staffAvatars } from "@/data/global";

/** Per-patient follow-ups (Stitch screen 21). */
export function PatientFollowUps({ items }) {
  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl max-w-5xl w-full mx-auto flex flex-col gap-gutter-md">
      <div className="flex flex-wrap gap-2">
        <button type="button" className="px-3.5 py-1.5 rounded-full bg-primary text-on-primary text-label-md">
          Open ({items.length})
        </button>
        {["Due soon", "Completed"].map((f) => (
          <button
            key={f}
            type="button"
            className="px-3.5 py-1.5 rounded-full bg-light-surface border border-light-outline text-label-md text-light-on-surface-subtle"
          >
            {f}
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <article className="bg-light-surface border border-light-outline rounded-lg p-gutter-lg shadow-sm">
          <p className="text-body-md text-light-on-surface-subtle">No open follow-ups for this patient.</p>
        </article>
      ) : null}

      {items.map((f) => (
        <article
          key={f.id}
          className="bg-light-surface border border-light-outline rounded-lg p-gutter-lg shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md"
        >
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="followup">Due {f.due}</Badge>
              <Badge tone={f.priorityTone ?? "warning"}>{f.priority}</Badge>
            </div>
            <h2 className="font-title text-title-md text-light-on-surface">{f.title}</h2>
            <div className="flex items-center gap-2 text-caption text-light-on-surface-subtle">
              <Image
                src={staffAvatars[f.owner]}
                alt={f.owner}
                width={40}
                height={40}
                className="w-5 h-5 rounded-full object-cover shrink-0"
              />
              <span>
                Owner: {f.owner} · Source: {f.source}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button variant="outline-sm">Reassign</Button>
            <Button variant="primary-md">
              Mark done
            </Button>
          </div>
        </article>
      ))}
    </main>
  );
}

const columns = [
  {
    key: "patient",
    label: "Patient",
    cell: (r) => (
      <Link href={`/patients/${r.patientId}/follow-ups`} className="hover:text-primary">
        {r.patient}
      </Link>
    ),
    className: "font-medium text-light-on-surface",
  },
  { key: "title", label: "Follow-up" },
  {
    key: "due",
    label: "Due date",
    cell: (r) => <span className={r.dueDanger ? "text-danger font-medium" : ""}>{r.due}</span>,
    className: "text-light-on-surface-subtle",
  },
  { key: "owner", label: "Owner" },
  { key: "status", label: "Status", cell: (r) => <Badge tone={r.statusTone}>{r.status}</Badge> },
  {
    key: "action",
    label: "Action",
    cell: () => (
      <button type="button" className="text-primary hover:underline text-label-md">
        Mark done
      </button>
    ),
  },
];

/** Clinic-wide follow-ups (Stitch screen 22). */
export function ClinicFollowUps() {
  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-lg max-w-7xl w-full mx-auto flex flex-col gap-gutter-lg">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        {followUpKpis.map((k) => (
          <div
            key={k.label}
            className="bg-light-surface border border-light-outline rounded-lg p-gutter-md shadow-sm"
          >
            <span className={`text-label-sm ${k.tone}`}>{k.label}</span>
            <p className={`font-headline text-headline-lg ${k.valueTone} tabular-nums mt-1`}>{k.value}</p>
          </div>
        ))}
      </div>
      <DataTable
        variant="boxed"
        columns={columns}
        rows={clinicFollowUps}
        caption="Follow-ups across all patients"
      />
    </main>
  );
}
