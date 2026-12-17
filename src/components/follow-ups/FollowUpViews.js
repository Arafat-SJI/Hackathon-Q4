import Image from "next/image";
import Link from "next/link";
import { FollowUpFilters, FollowUpForm, MarkDoneButton } from "@/components/follow-ups/FollowUpClient";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import DataTable from "@/components/ui/DataTable";

const PILL_ACTIVE = "px-3.5 py-1.5 rounded-full bg-primary text-on-primary text-label-md";
const PILL = "px-3.5 py-1.5 rounded-full bg-light-surface border border-light-outline text-label-md text-light-on-surface-subtle";

function OwnerAvatar({ person }) {
  if (person.avatar) {
    return (
      <Image src={person.avatar} alt={person.name} width={40} height={40} className="w-5 h-5 rounded-full object-cover shrink-0" />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="w-5 h-5 rounded-full bg-primary-light text-on-primary-light text-[10px] font-medium flex items-center justify-center shrink-0"
    >
      {person.initials}
    </span>
  );
}

/**
 * Per-patient follow-ups (Stitch screen 21).
 * `view` = { items, counts, filter, editId, adding, staff, base } from the page.
 */
export function PatientFollowUps({ patientId, view }) {
  const base = `/patients/${patientId}/follow-ups`;
  const pills = [
    ["open", `Open (${view.counts.open})`],
    ["soon", `Due soon (${view.counts.soon})`],
    ["completed", `Completed (${view.counts.completed})`],
  ];
  const filterHref = (key) => (key === "open" ? base : `${base}?filter=${key}`);
  const selfHref = view.filter === "open" ? base : `${base}?filter=${view.filter}`;
  const withParam = (key, value) => `${selfHref}${selfHref.includes("?") ? "&" : "?"}${key}=${value}`;
  const empty = {
    open: "No open follow-ups for this patient.",
    soon: "Nothing due in the next 7 days.",
    completed: "No completed follow-ups yet.",
  }[view.filter];

  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl max-w-5xl w-full mx-auto flex flex-col gap-gutter-md">
      <div className="flex flex-wrap gap-2">
        {pills.map(([key, label]) => (
          <Link key={key} href={filterHref(key)} scroll={false} className={view.filter === key ? PILL_ACTIVE : PILL}>
            {label}
          </Link>
        ))}
      </div>

      {view.adding ? <FollowUpForm patientId={patientId} staff={view.staff} cancelHref={selfHref} /> : null}

      {view.items.length === 0 ? (
        <article className="bg-light-surface border border-light-outline rounded-lg p-gutter-lg shadow-sm">
          <p className="text-body-md text-light-on-surface-subtle">{empty}</p>
        </article>
      ) : null}

      {view.items.map((f) =>
        view.editId === f.id ? (
          <FollowUpForm key={f.id} patientId={patientId} item={f} staff={view.staff} cancelHref={selfHref} />
        ) : (
          <article
            key={f.id}
            className="bg-light-surface border border-light-outline rounded-lg p-gutter-lg shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md"
          >
            <div className="flex flex-col gap-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={f.dueDanger ? "danger" : "followup"}>
                  {f.dueDate ? `Due ${f.due}` : f.due}
                </Badge>
                <Badge tone={f.priorityTone ?? "warning"}>{f.priority}</Badge>
                {f.statusKey !== "scheduled" && f.statusKey !== "open" ? <Badge tone={f.statusTone}>{f.status}</Badge> : null}
              </div>
              <h2 className="font-title text-title-md text-light-on-surface">{f.title}</h2>
              <div className="flex items-center gap-2 text-caption text-light-on-surface-subtle">
                <OwnerAvatar person={f.ownerPerson} />
                <span>
                  Owner: {f.owner} · Source:{" "}
                  {f.sourceHref ? (
                    <Link href={f.sourceHref} className="hover:text-primary hover:underline">
                      {f.source}
                    </Link>
                  ) : (
                    f.source
                  )}
                  {f.completedBy ? ` · Done by ${f.completedBy}` : ""}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {f.open ? (
                <Button variant="outline-sm" href={withParam("edit", f.id)} scroll={false}>
                  Reassign
                </Button>
              ) : null}
              <MarkDoneButton id={f.id} completed={f.completed} variant={f.completed ? "outline-sm" : "primary-md"} />
            </div>
          </article>
        ),
      )}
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
    cell: (r) => (
      <span className="inline-flex items-center gap-3">
        {r.open || r.completed ? (
          <MarkDoneButton id={r.id} completed={r.completed} className="text-primary hover:underline text-label-md disabled:opacity-60" />
        ) : null}
        {r.open ? (
          <Link
            href={`/patients/${r.patientId}/follow-ups?edit=${r.id}`}
            className="text-light-on-surface-subtle hover:text-primary hover:underline text-label-md"
          >
            Edit
          </Link>
        ) : null}
      </span>
    ),
  },
];

/** Clinic-wide follow-ups (Stitch screen 22). `view` = { kpis, rows, filters, staff }. */
export function ClinicFollowUps({ view }) {
  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-lg max-w-7xl w-full mx-auto flex flex-col gap-gutter-lg">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        {view.kpis.map((k) => (
          <Link
            key={k.label}
            href={k.href}
            className="bg-light-surface border border-light-outline rounded-lg p-gutter-md shadow-sm hover:border-primary/40"
          >
            <span className={`text-label-sm ${k.tone}`}>{k.label}</span>
            <p className={`font-headline text-headline-lg ${k.valueTone} tabular-nums mt-1`}>{k.value}</p>
          </Link>
        ))}
      </div>
      <FollowUpFilters
        status={view.filters.status === "open" ? "" : view.filters.status}
        owner={view.filters.owner}
        range={view.filters.range === "all" ? "" : view.filters.range}
        staff={view.staff}
      />
      {view.rows.length ? (
        <DataTable variant="boxed" columns={columns} rows={view.rows} caption="Follow-ups across all patients" />
      ) : (
        <section className="bg-light-surface border border-light-outline rounded-lg p-gutter-lg shadow-sm">
          <p className="text-body-md text-light-on-surface-subtle">No follow-ups match these filters.</p>
        </section>
      )}
    </main>
  );
}
