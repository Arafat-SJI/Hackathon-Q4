import Link from "next/link";
import Badge from "@/components/ui/Badge";
import Icon from "@/components/ui/Icon";
import Marked from "@/components/ui/Marked";
import { memoryCounts } from "@/data/clinical";

const SECTION = "bg-light-surface border border-light-outline rounded-lg shadow-sm";

const COUNT_TONES = {
  allergy: "bg-cat-allergy-bg text-cat-allergy-text",
  medication: "bg-cat-medication-bg text-cat-medication-text",
  decision: "bg-cat-decision-bg text-cat-decision-text",
  reason: "bg-cat-reason-bg text-cat-reason-text",
  followup: "bg-cat-followup-bg text-cat-followup-text",
  context: "bg-cat-context-bg text-cat-context-text",
};

/** Memory panel: category counts, filters, items and detail drawer (Stitch screen 16). */
export function MemoryPanel({ patientId, items }) {
  const selected = items.find((i) => i.selected) ?? items[0];
  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-lg max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
      <div className="lg:col-span-8 flex flex-col gap-gutter-md">
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-gutter-sm">
          {memoryCounts[patientId].map(([tone, count, label]) => (
            <div key={tone} className={`p-2.5 rounded-md ${COUNT_TONES[tone]} text-center`}>
              <p className="text-title-md tabular-nums">{count}</p>
              <p className="text-label-sm">{label}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-sm">
          <div className="flex-1 relative">
            <Icon
              name="search"
              className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-light-on-surface-subtle"
            />
            <input
              type="search"
              aria-label="Search memory"
              placeholder="Filter memory items…"
              className="w-full min-h-11 pl-9 pr-3 py-2 rounded border border-light-outline-strong bg-light-surface text-body-md focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          </div>
          <label className="inline-flex items-center gap-2 px-3 py-2 rounded border border-light-outline bg-light-surface text-label-md text-light-on-surface cursor-pointer">
            <input type="checkbox" className="rounded text-primary focus:ring-primary" />
            <span>Show forgotten items</span>
          </label>
        </div>

        <div className="flex flex-col gap-gutter-sm">
          {items.map((m) => (
            <article
              key={m.id}
              className={`bg-light-surface rounded-lg p-gutter-md shadow-sm flex flex-col gap-gutter-sm ${
                m.id === selected.id ? "border-2 border-primary" : "border border-light-outline"
              }`}
            >
              <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
                <div className="flex items-center gap-gutter-xs">
                  <Badge tone={m.tone}>{m.category}</Badge>
                  <Badge tone={m.statusTone}>{m.status}</Badge>
                </div>
                <span className="font-mono text-mono-sm text-light-on-surface-subtle">{m.confidence}</span>
              </div>
              <Link
                href={`/patients/${patientId}/memory/${m.id}`}
                className="text-body-lg text-light-on-surface font-medium hover:text-primary"
              >
                {m.text}
              </Link>
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm text-caption text-light-on-surface-subtle pt-1 border-t border-light-outline">
                <span>{m.source}</span>
                <div className="flex items-center gap-gutter-sm">
                  {m.needsVerify ? (
                    <button type="button" className="px-2.5 py-1 rounded bg-primary text-on-primary text-label-sm">
                      Verify
                    </button>
                  ) : (
                    <button type="button" className="text-primary hover:underline font-medium">
                      Edit
                    </button>
                  )}
                  <button type="button" className="text-danger hover:underline font-medium">
                    Forget
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      <aside
        className={`lg:col-span-4 bg-light-surface/90 backdrop-blur-md border border-light-outline rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md self-start`}
      >
        <div className="flex items-center justify-between border-b border-light-outline pb-gutter-sm">
          <h2 className="font-title text-title-md text-light-on-surface">Selected memory item</h2>
          <Badge tone={selected.tone}>{selected.category}</Badge>
        </div>
        <p className="text-body-lg text-light-on-surface font-medium">{selected.text}</p>
        <div className="p-3 rounded-md bg-light-background border border-light-outline flex flex-col gap-1">
          <span className="text-label-sm text-light-on-surface-subtle">Highlighted source quote</span>
          <p className="text-body-md text-light-on-surface">
            &ldquo;
            <Marked segments={selected.quote} className="px-1 rounded" />
            &rdquo;
          </p>
        </div>
        <div className="flex flex-col gap-gutter-xs text-caption text-light-on-surface-subtle">
          <span>{selected.created}</span>
          <span>{selected.verifiedBy}</span>
          <span>{selected.citedIn}</span>
        </div>
        <div className="flex items-center gap-gutter-sm pt-gutter-sm border-t border-light-outline">
          <button
            type="button"
            className="flex-1 py-2.5 min-h-[44px] rounded border border-light-outline-strong text-label-md text-light-on-surface"
          >
            Edit
          </button>
          <button type="button" className="flex-1 py-2.5 min-h-[44px] rounded bg-danger text-on-danger text-label-md">
            Forget item
          </button>
        </div>
      </aside>
    </main>
  );
}

/** Memory item detail: source quote, copilot usage, change history (Stitch screen 17). */
export function MemoryDetail({ patientId, item }) {
  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
      <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
        <section className={`${SECTION} p-gutter-lg flex flex-col gap-gutter-sm`}>
          <h2 className="font-title text-title-md text-light-on-surface">Source note quote</h2>
          <p className="text-body-md text-light-on-surface bg-light-background p-3 rounded border border-light-outline">
            &ldquo;
            <Marked segments={item.detailQuote} className="px-1 rounded" />
            &rdquo;
          </p>
          <p className="text-caption text-light-on-surface-subtle">{item.from}</p>
        </section>

        <section className="bg-ai-surface border border-ai-border rounded-lg p-gutter-lg flex flex-col gap-gutter-sm">
          <h2 className="font-title text-title-md text-on-ai-surface">
            Used in Copilot answers ({item.citedIn.match(/\d+/)?.[0] ?? item.usedIn.length})
          </h2>
          {item.usedIn.map((u) => (
            <div
              key={u.q}
              className="p-3 rounded bg-light-surface border border-ai-border flex items-center justify-between gap-gutter-sm"
            >
              <div>
                <p className="text-body-md text-light-on-surface font-medium">&ldquo;{u.q}&rdquo;</p>
                <p className="text-caption text-light-on-surface-subtle">{u.meta}</p>
              </div>
              <Link
                href={`/patients/${patientId}/chat/${u.sessionId}`}
                className="text-label-md text-accent hover:underline shrink-0"
              >
                Open session
              </Link>
            </div>
          ))}
        </section>
      </div>

      <aside className={`lg:col-span-5 ${SECTION} p-gutter-lg flex flex-col gap-gutter-md self-start`}>
        <h2 className="font-title text-title-md text-light-on-surface">Change history</h2>
        <ol className="flex flex-col gap-gutter-md border-l-2 border-light-outline pl-4">
          {item.history.map((h) => (
            <li key={h.title} className="flex flex-col gap-1">
              <span className="text-label-md text-light-on-surface">{h.title}</span>
              <span className="text-caption text-light-on-surface-subtle">{h.meta}</span>
            </li>
          ))}
        </ol>
      </aside>
    </main>
  );
}

/** Decision timeline grouped by visit (Stitch screen 18). */
export function TimelineView({ blocks }) {
  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl max-w-4xl w-full mx-auto flex flex-col gap-gutter-lg">
      {blocks.map((b) => (
        <section key={b.title} className={`${SECTION} p-gutter-lg flex flex-col gap-gutter-md`}>
          <div className="flex items-center justify-between gap-gutter-sm border-b border-light-outline pb-2">
            <h2 className="font-title text-title-md text-light-on-surface">{b.title}</h2>
            <span className="text-caption text-light-on-surface-subtle shrink-0">{b.author}</span>
          </div>
          <div className="flex flex-col gap-gutter-sm pl-4 border-l-2 border-primary">
            {b.entries.map((e) => (
              <div key={e.text} className="flex items-start gap-2">
                <Badge tone={e.tone} size="sm" className="shrink-0">
                  {e.category}
                </Badge>
                {e.why ? (
                  <div>
                    <p className="text-body-md text-light-on-surface font-medium">{e.text}</p>
                    <p className="text-caption text-cat-reason-text">Why: {e.why}</p>
                  </div>
                ) : (
                  <p className="text-body-md text-light-on-surface">{e.text}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
