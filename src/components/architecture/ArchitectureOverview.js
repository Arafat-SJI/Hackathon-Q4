import LiveStatus from "@/components/architecture/LiveStatus";
import { dataModel, loopSteps } from "@/data/global";

const LOOP = {
  plain: {
    box: "bg-light-background border border-light-outline",
    step: "text-primary",
    title: "text-light-on-surface",
    note: "text-light-on-surface-subtle",
  },
  primary: {
    box: "bg-primary-light/50 border border-primary/30",
    step: "text-on-primary-light",
    title: "text-on-primary-light",
    note: "text-on-primary-light",
  },
  ai: {
    box: "bg-ai-surface border border-ai-border",
    step: "text-accent",
    title: "text-on-ai-surface",
    note: "text-on-ai-surface",
  },
};

const PANEL = "bg-light-surface border border-light-outline rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-sm";

/** Memory-first architecture overview (Stitch screen 26) with live status from getArchitectureStatus(). */
export default function ArchitectureOverview({ status }) {
  const tables = new Map((status?.tables ?? []).map((t) => [t.name, t]));
  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl max-w-7xl w-full mx-auto flex flex-col gap-gutter-xl">
      {status ? <LiveStatus initial={status} /> : null}

      <section className={`${PANEL} gap-gutter-md`}>
        <h2 className="font-title text-title-lg text-light-on-surface">Memory-first retrieval loop</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-gutter-md">
          {loopSteps.map((s) => {
            const t = LOOP[s.tone];
            return (
              <div key={s.step} className={`p-gutter-md rounded-md ${t.box} flex flex-col gap-1`}>
                <span className={`text-label-sm ${t.step}`}>{s.step}</span>
                <p className={`text-title-md ${t.title}`}>{s.title}</p>
                <p className={`text-caption ${t.note}`}>{s.note}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="flex flex-col gap-gutter-md">
        <h2 className="font-title text-title-lg text-light-on-surface">Supabase Postgres data model</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
          {dataModel.map(([name, cols]) => (
            <div key={name} className="bg-light-surface border border-light-outline rounded-lg p-gutter-md shadow-sm">
              <h3 className="font-mono text-mono-sm text-primary mb-2">{name}</h3>
              <p className="text-caption text-light-on-surface-subtle break-words">{cols}</p>
              {tables.has(name) ? (
                <p className="text-label-sm text-light-on-surface mt-2 tabular-nums">
                  {new Intl.NumberFormat("en-US").format(tables.get(name).rows)} rows · RLS {tables.get(name).rls ? "on" : "off"}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      </section>

      <section className={PANEL}>
        <h2 className="font-title text-title-md text-light-on-surface">Memory lifecycle &amp; security</h2>
        <p className="text-body-md text-light-on-surface-subtle">
          Extracted → Needs review → Verified → Edited → Forgotten / Restored. Row-level security (RLS) scopes every
          patient and memory item to the authenticated clinic.
        </p>
      </section>

      <section className={PANEL}>
        <h2 className="font-title text-title-md text-light-on-surface">Scalability notes</h2>
        <p className="text-body-md text-light-on-surface-subtle">
          Patient memory queries are indexed by clinic_id, patient_id, and active status for sub-50ms retrieval before
          LLM prompt assembly. Asynchronous extraction queues isolate note ingestion from interactive copilot latency,
          while pgvector hybrid indexing supports cross-patient semantic memory search as clinic volume grows.
        </p>
      </section>
    </main>
  );
}
