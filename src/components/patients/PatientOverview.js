import Link from "next/link";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card, { SectionCard } from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";
const viewAll = "text-label-md text-primary hover:underline";
const row = "p-3 rounded-md bg-light-background border border-light-outline";

function Empty({ children }) {
  return <p className="text-body-md text-light-on-surface-subtle">{children}</p>;
}

/** Body of the patient overview tab (Stitch screen 10). */
export default function PatientOverview({ patient, overview: data }) {
  const base = `/patients/${patient.id}`;
  const notes = data.notes;

  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-lg max-w-7xl w-full mx-auto flex flex-col gap-gutter-lg">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        {data.summary.map((s) => (
          <Card key={s.label} padding="md">
            <span className={`text-label-sm ${s.tone}`}>{s.label}</span>
            <p className="font-headline text-headline-lg text-light-on-surface tabular-nums mt-1">{s.value}</p>
            <span className="text-caption text-light-on-surface-subtle">{s.note}</span>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
          <SectionCard
            title="Memory snapshot"
            action={
              <Link href={`${base}/memory`} className={viewAll}>
                View in Memory Panel
              </Link>
            }
          >
            <div className="flex flex-col gap-gutter-sm">
              {data.snapshot.length ? null : <Empty>No memory recorded yet.</Empty>}
              {data.snapshot.map((m) => (
                <div key={m.id} className={`${row} flex items-start justify-between gap-gutter-sm`}>
                  <div className="flex flex-col gap-1">
                    <Badge tone={m.tone} className="self-start">
                      {m.category}
                    </Badge>
                    <p className="text-body-md text-light-on-surface">{m.text}</p>
                  </div>
                  <Badge tone={m.verified ? "success" : "warning"} className="shrink-0">
                    {m.verified ? "Verified" : "Unverified"}
                  </Badge>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard
            title="Latest decisions"
            action={
              <Link href={`${base}/timeline`} className={viewAll}>
                View timeline
              </Link>
            }
          >
            <div className="flex flex-col gap-gutter-sm">
              {data.decisions.length ? null : <Empty>No decisions recorded yet.</Empty>}
              {data.decisions.map((d) => (
                <div key={d.id} className={`${row} flex flex-col gap-1`}>
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="decision">Decision</Badge>
                    <span className="text-caption text-light-on-surface-subtle">{d.date}</span>
                  </div>
                  <p className="text-body-md text-light-on-surface font-medium">{d.text}</p>
                  <p className="text-caption text-cat-reason-text">Why: {d.why}</p>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard
            title="Recent notes"
            action={
              <Link href={`${base}/notes`} className={viewAll}>
                All visit notes
              </Link>
            }
          >
            <div className="flex flex-col gap-gutter-sm">
              {notes.length ? null : <Empty>No visit notes yet.</Empty>}
              {notes.map((n) => (
                <Link key={n.id} href={`${base}/notes/${n.id}`} className={`${row} flex flex-col gap-1 hover:border-primary`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-label-lg text-light-on-surface">{n.title}</span>
                    <Badge tone={n.statusTone}>{n.detailStatus}</Badge>
                  </div>
                  <p className="text-caption text-light-on-surface-subtle">
                    {n.when} · {n.byline} · {n.brief}
                  </p>
                </Link>
              ))}
            </div>
          </SectionCard>

          <Card as="section" variant="ai" className="flex flex-col gap-gutter-sm">
            <div className="flex items-center gap-1.5 text-accent">
              <Icon name="sparkles" className="w-4 h-4" />
              <h2 className="font-title text-title-lg text-on-ai-surface">Recent copilot questions</h2>
            </div>
            {data.questions.length ? null : (
              <p className="text-body-md text-light-on-surface-subtle">No copilot questions yet.</p>
            )}
            {data.questions.map((q, i) => (
              <div
                key={`${i}-${q.q}`}
                className="p-3 rounded bg-light-surface border border-ai-border flex items-center justify-between gap-gutter-sm"
              >
                <p className="text-body-md text-light-on-surface">&ldquo;{q.q}&rdquo;</p>
                <span className="text-caption text-light-on-surface-subtle shrink-0">{q.meta}</span>
              </div>
            ))}
          </Card>
        </div>

        <aside className="lg:col-span-4 flex flex-col gap-gutter-lg">
          <SectionCard title="Patient details">
            <dl className="flex flex-col gap-gutter-sm text-body-md">
              {[
                ["Date of birth", patient.dob],
                ["Phone", patient.phone],
                ["Emergency", patient.emergency],
                ["Primary doctor", patient.doctor],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-gutter-sm">
                  <dt className="text-light-on-surface-subtle">{k}</dt>
                  <dd className="text-light-on-surface text-right">{v}</dd>
                </div>
              ))}
            </dl>
            <Button variant="outline-md" href={`${base}/edit`} className="w-full">
              Edit patient
            </Button>
          </SectionCard>
        </aside>
      </div>
    </main>
  );
}
