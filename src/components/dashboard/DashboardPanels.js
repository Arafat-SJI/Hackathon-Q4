import Link from "next/link";
import CountUp from "@/components/reactbits/CountUp";
import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import DataTable from "@/components/ui/DataTable";
import Icon from "@/components/ui/Icon";
import SpotCard from "@/components/ui/SpotCard";

export function PrimaryKpis({ primaryKpis }) {
  return (
    <section aria-label="Key metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
      {primaryKpis.map((kpi) => (
        <SpotCard key={kpi.label} className="p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-xs">
          <div className="flex items-center justify-between gap-2 text-light-on-surface-subtle">
            <span className="text-label-md">{kpi.label}</span>
            <Icon name={kpi.icon} className={`w-4 h-4 shrink-0 ${kpi.iconTone}`} />
          </div>
          <p className={`font-headline text-headline-lg tabular-nums ${kpi.valueTone ?? "text-light-on-surface"}`}>
            <CountUp to={kpi.value} duration={1.2} />
          </p>
          <span className={`text-caption ${kpi.noteTone}`}>{kpi.note}</span>
        </SpotCard>
      ))}
    </section>
  );
}

export function QualityKpis({ qualityKpis }) {
  return (
    <section aria-label="Quality metrics" className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
      {qualityKpis.map((kpi) => (
        <Card
          key={kpi.label}
          padding="md"
          variant={kpi.ai ? "ai" : "default"}
          className={`flex items-center justify-between ${kpi.ai ? "" : "shadow-none"}`}
        >
          <div>
            <p className={`text-label-md ${kpi.ai ? "text-on-ai-surface" : "text-light-on-surface-subtle"}`}>{kpi.label}</p>
            <p
              className={`font-headline text-headline-md tabular-nums ${
                kpi.ai ? "text-on-ai-surface" : (kpi.valueTone ?? "text-light-on-surface")
              }`}
            >
              {kpi.value}
            </p>
          </div>
          <span
            className={`w-10 h-10 rounded flex items-center justify-center ${
              kpi.ai ? "bg-light-surface text-accent" : kpi.iconBox
            }`}
          >
            <Icon name={kpi.icon} className="w-5 h-5" />
          </span>
        </Card>
      ))}
    </section>
  );
}

export function NeedsReview({ reviewItems, total }) {
  return (
    <Card as="section" className="lg:col-span-7 flex flex-col gap-gutter-md">
      <div className="flex items-center justify-between">
        <h2 className="font-title text-title-lg text-light-on-surface">Needs your review</h2>
        <Badge tone={total ? "warning" : "success"}>{total ? `${total} pending` : "All clear"}</Badge>
      </div>
      <div className="flex flex-col gap-gutter-sm">
        {reviewItems.length ? null : (
          <p className="text-body-md text-light-on-surface-subtle">
            Nothing is waiting for review. Facts extracted from visit notes will appear here.
          </p>
        )}
        {reviewItems.map((item) => (
          <div
            key={item.id}
            className="p-gutter-md rounded-md border border-light-outline bg-light-background flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm"
          >
            <div className="flex flex-col gap-1 min-w-0">
              <div className="flex items-center gap-gutter-xs flex-wrap">
                <span className="text-label-lg text-light-on-surface">{item.patient}</span>
                <Badge size="sm" tone={item.tone}>
                  {item.category}
                </Badge>
              </div>
              <p className="text-body-md text-light-on-surface">{item.text}</p>
              <span className="text-caption text-light-on-surface-subtle">{item.source}</span>
            </div>
            <Button
              href={item.href}
              variant="primary-sm"
              className="self-start sm:self-center shrink-0"
            >
              Review
            </Button>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function UpcomingFollowUps({ upcomingFollowUps }) {
  const columns = [
    { key: "patient", label: "Patient", className: "font-medium text-light-on-surface" },
    { key: "reason", label: "Reason", className: "text-light-on-surface-subtle" },
    {
      key: "due",
      label: "Due date",
      cell: (r) => <span className={r.dueOverdue ? "text-danger font-medium" : ""}>{r.due}</span>,
      className: "text-light-on-surface-subtle",
    },
    { key: "owner", label: "Owner", className: "text-light-on-surface-subtle" },
    {
      key: "status",
      label: "Status",
      cell: (r) => <Badge tone={r.statusTone}>{r.status}</Badge>,
    },
  ];
  return (
    <Card as="section" className="lg:col-span-12 flex flex-col gap-gutter-md">
      <div className="flex items-center justify-between">
        <h2 className="font-title text-title-lg text-light-on-surface">Upcoming follow-ups</h2>
        <Link href="/follow-ups" className="text-label-md text-primary hover:underline">
          View all follow-ups
        </Link>
      </div>
      {upcomingFollowUps.length ? (
        <DataTable columns={columns} rows={upcomingFollowUps} caption="Upcoming follow-ups" />
      ) : (
        <p className="text-body-md text-light-on-surface-subtle">No open follow-ups.</p>
      )}
    </Card>
  );
}

export function RecentActivity({ recentActivity }) {
  return (
    <Card as="section" className="lg:col-span-5 flex flex-col gap-gutter-md">
      <h2 className="font-title text-title-lg text-light-on-surface">Recent activity</h2>
      {recentActivity.length ? null : <p className="text-body-md text-light-on-surface-subtle">No activity yet.</p>}
      <ul className="flex flex-col gap-gutter-sm">
        {recentActivity.map((item) => (
          <li
            key={item.id}
            className={`flex items-start gap-gutter-sm p-2.5 rounded-md border ${
              item.ai ? "bg-ai-surface border-ai-border" : "bg-light-background border-light-outline"
            }`}
          >
            <span className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${item.iconTone}`}>
              <Icon name={item.icon} className="w-4 h-4" />
            </span>
            <div>
              <p className={`text-body-md ${item.ai ? "text-on-ai-surface" : "text-light-on-surface"}`}>
                {item.text.map((part, i) =>
                  typeof part === "string" ? (
                    part
                  ) : (
                    <span key={i} className={`font-medium ${part.className ?? ""}`.trim()}>
                      {part.strong}
                    </span>
                  ),
                )}
              </p>
              <span className={`text-caption ${item.ai ? "text-on-ai-surface/80" : "text-light-on-surface-subtle"}`}>
                {item.time}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function RecentPatients({ recentPatientRows: rows }) {
  const columns = [
    {
      key: "patient",
      label: "Patient",
      cell: (r) => (
        <Link href={`/patients/${r.patient.id}`} className="flex items-center gap-gutter-sm">
          <Avatar person={r.patient} size="xs" />
          <div>
            <p className="font-medium text-light-on-surface">{r.patient.name}</p>
            <p className="font-mono text-mono-sm text-light-on-surface-subtle">{r.patient.code}</p>
          </div>
        </Link>
      ),
    },
    { key: "lastVisit", label: "Last visit", className: "text-light-on-surface-subtle" },
    { key: "memory", label: "Memory", className: "tabular-nums" },
    {
      key: "followUp",
      label: "Follow-ups",
      cell: (r) => (
        <Badge size="sm" tone={r.followUpTone}>
          {r.followUp}
        </Badge>
      ),
    },
  ];
  return (
    <Card as="section" className="lg:col-span-7 flex flex-col gap-gutter-md">
      <div className="flex items-center justify-between">
        <h2 className="font-title text-title-lg text-light-on-surface">Recent patients</h2>
        <Link href="/patients" className="text-label-md text-primary hover:underline">
          View all
        </Link>
      </div>
      {rows.length ? (
        <DataTable columns={columns} rows={rows} caption="Recent patients" />
      ) : (
        <p className="text-body-md text-light-on-surface-subtle">No patients yet. Add your first patient to get started.</p>
      )}
    </Card>
  );
}

export function MemoryChart({ memoryBars }) {
  return (
    <Card as="section" className="lg:col-span-5 flex flex-col gap-gutter-md">
      <div className="flex items-center justify-between gap-gutter-sm">
        <h2 className="font-title text-title-lg text-light-on-surface">Memory created (14 days)</h2>
        <span className="text-caption text-light-on-surface-subtle">Stacked by category</span>
      </div>
      <div className="h-44 flex items-end justify-between gap-1.5 pt-4 px-1" role="img" aria-label="Memory items created over the last 14 days, stacked by category">
        {memoryBars.map((bar) => (
          <div key={bar.label} className="flex-1 min-w-0 flex flex-col items-center gap-1">
            <div className="w-full flex flex-col gap-0.5">
              <div className={`${bar.top[0]} ${bar.top[1]} rounded-t-sm`} />
              <div className={`${bar.bottom[0]} ${bar.bottom[1]} rounded-b-sm`} />
            </div>
            <span className="text-caption text-light-on-surface-subtle">{bar.label}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}
