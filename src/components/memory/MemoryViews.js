import Link from "next/link";
import Badge from "@/components/ui/Badge";
import Icon from "@/components/ui/Icon";
import Marked from "@/components/ui/Marked";
import { AddMemoryForm, MemoryFilters, VerifyButton } from "@/components/memory/MemoryClient";

const SECTION = "bg-light-surface border border-light-outline rounded-lg shadow-sm";

const COUNT_TONES = {
  allergy: "bg-cat-allergy-bg text-cat-allergy-text",
  medication: "bg-cat-medication-bg text-cat-medication-text",
  decision: "bg-cat-decision-bg text-cat-decision-text",
  reason: "bg-cat-reason-bg text-cat-reason-text",
  followup: "bg-cat-followup-bg text-cat-followup-text",
  context: "bg-cat-context-bg text-cat-context-text",
};

/**
 * Memory panel: category counts, filters, items and detail drawer (Stitch screen 16).
 * `patientId` is the URL segment; `filters` = { q, showForgotten, adding, selectedId }.
 */
export function MemoryPanel({ patientId, items, counts, filters = {} }) {
  const base = `/patients/${patientId}/memory`;
  const selected = items.find((i) => i.id === filters.selectedId) ?? items[0];
  const selectHref = (id) => {
    const qs = new URLSearchParams();
    if (filters.q) qs.set("q", filters.q);
    if (filters.showForgotten) qs.set("status", "all");
    qs.set("item", id);
    return `${base}?${qs}`;
  };
  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-lg max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
      <div className="lg:col-span-8 flex flex-col gap-gutter-md">
        {filters.adding ? <AddMemoryForm patientId={patientId} /> : null}

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-gutter-sm">
          {counts.map(([tone, count, label]) => (
            <div key={tone} className={`p-2.5 rounded-md ${COUNT_TONES[tone]} text-center`}>
              <p className="text-title-md tabular-nums">{count}</p>
              <p className="text-label-sm">{label}</p>
            </div>
          ))}
        </div>

        <MemoryFilters q={filters.q} showForgotten={filters.showForgotten} />

        <div className="flex flex-col gap-gutter-sm">
          {!items.length ? (
            <div className={`${SECTION} p-gutter-lg text-center flex flex-col items-center gap-gutter-xs`}>
              <Icon name="brain" className="w-6 h-6 text-light-on-surface-subtle" />
              <p className="text-body-md text-light-on-surface">
                {filters.q ? `No memory items match “${filters.q}”.` : "No memory recorded for this patient yet."}
              </p>
              <p className="text-caption text-light-on-surface-subtle">
                Approved facts from visit notes appear here. You can also add memory manually.
              </p>
            </div>
          ) : null}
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
                  {m.id !== selected.id ? (
                    <Link href={selectHref(m.id)} scroll={false} className="hover:text-primary hover:underline">
                      Details
                    </Link>
                  ) : null}
                  {m.statusKey === "forgotten" ? (
                    <Link href={`${base}/${m.id}?mode=restore`} className="text-primary hover:underline font-medium">
                      Restore
                    </Link>
                  ) : (
                    <>
                      {m.needsVerify ? (
                        <VerifyButton
                          memoryId={m.id}
                          className="px-2.5 py-1 rounded bg-primary text-on-primary text-label-sm disabled:opacity-60"
                        />
                      ) : m.statusKey === "active" ? (
                        <Link href={`${base}/${m.id}?mode=edit`} className="text-primary hover:underline font-medium">
                          Edit
                        </Link>
                      ) : null}
                      <Link href={`${base}/${m.id}?mode=forget`} className="text-danger hover:underline font-medium">
                        Forget
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {selected ? (
        <aside
          className={`lg:col-span-4 bg-light-surface/90 backdrop-blur-md border border-light-outline rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md self-start`}
        >
          <div className="flex items-center justify-between border-b border-light-outline pb-gutter-sm">
            <h2 className="font-title text-title-md text-light-on-surface">Selected memory item</h2>
            <Badge tone={selected.tone}>{selected.category}</Badge>
          </div>
          <Link
            href={`${base}/${selected.id}`}
            className="text-body-lg text-light-on-surface font-medium hover:text-primary"
          >
            {selected.text}
          </Link>
          {selected.quote.length ? (
            <div className="p-3 rounded-md bg-light-background border border-light-outline flex flex-col gap-1">
              <span className="text-label-sm text-light-on-surface-subtle">Highlighted source quote</span>
              <p className="text-body-md text-light-on-surface">
                &ldquo;
                <Marked segments={selected.quote} className="px-1 rounded" />
                &rdquo;
              </p>
            </div>
          ) : null}
          <div className="flex flex-col gap-gutter-xs text-caption text-light-on-surface-subtle">
            <span>{selected.created}</span>
            <span>{selected.verifiedBy}</span>
            <span>{selected.citedIn}</span>
            {selected.forgetReason ? <span className="text-danger">Forgotten: {selected.forgetReason}</span> : null}
          </div>
          <div className="flex items-center gap-gutter-sm pt-gutter-sm border-t border-light-outline">
            {selected.statusKey === "forgotten" ? (
              <Link
                href={`${base}/${selected.id}?mode=restore`}
                className="flex-1 py-2.5 min-h-[44px] rounded border border-light-outline-strong text-label-md text-light-on-surface text-center"
              >
                Restore item
              </Link>
            ) : (
              <>
                {selected.statusKey === "active" ? (
                  <Link
                    href={`${base}/${selected.id}?mode=edit`}
                    className="flex-1 py-2.5 min-h-[44px] rounded border border-light-outline-strong text-label-md text-light-on-surface text-center"
                  >
                    Edit
                  </Link>
                ) : null}
                <Link
                  href={`${base}/${selected.id}?mode=forget`}
                  className="flex-1 py-2.5 min-h-[44px] rounded bg-danger text-on-danger text-label-md text-center"
                >
                  Forget item
                </Link>
              </>
            )}
          </div>
        </aside>
      ) : null}
    </main>
  );
}

/** Memory item detail: source quote, copilot usage, change history (Stitch screen 17). */
export function MemoryDetail({ patientId, item, actionPanel = null }) {
  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
      <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
        {actionPanel}
        {item.forgetReason ? (
          <p role="status" className="p-3 rounded-md bg-danger-container text-on-danger-container text-body-md">
            Forgotten — never used by the copilot. Reason: {item.forgetReason}
          </p>
        ) : null}
        <section className={`${SECTION} p-gutter-lg flex flex-col gap-gutter-sm`}>
          <h2 className="font-title text-title-md text-light-on-surface">Source note quote</h2>
          <p className="text-body-md text-light-on-surface bg-light-background p-3 rounded border border-light-outline">
            &ldquo;
            <Marked segments={item.detailQuote} className="px-1 rounded" />
            &rdquo;
          </p>
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <p className="text-caption text-light-on-surface-subtle">{item.from}</p>
            {item.sourceNoteHref ? (
              <Link href={item.sourceNoteHref} className="text-label-md text-primary hover:underline shrink-0">
                Open source note
              </Link>
            ) : null}
          </div>
        </section>

        <section className="bg-ai-surface border border-ai-border rounded-lg p-gutter-lg flex flex-col gap-gutter-sm">
          <h2 className="font-title text-title-md text-on-ai-surface">
            Used in Copilot answers ({item.usedIn.length})
          </h2>
          {!item.usedIn.length ? (
            <p className="text-caption text-on-ai-surface">Not cited in any copilot answer yet.</p>
          ) : null}
          {item.usedIn.map((u) => (
            <div
              key={u.key}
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
            <li key={h.key} className="flex flex-col gap-1">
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
      {!blocks.length ? (
        <section className={`${SECTION} p-gutter-lg text-center flex flex-col items-center gap-gutter-xs`}>
          <Icon name="history" className="w-6 h-6 text-light-on-surface-subtle" />
          <p className="text-body-md text-light-on-surface">Nothing on this patient&apos;s timeline yet.</p>
          <p className="text-caption text-light-on-surface-subtle">
            Visit notes, decisions, memory changes, follow-ups and copilot sessions appear here in order.
          </p>
        </section>
      ) : null}
      {blocks.map((b) => (
        <section key={b.key ?? b.title} className={`${SECTION} p-gutter-lg flex flex-col gap-gutter-md`}>
          <div className="flex items-center justify-between gap-gutter-sm border-b border-light-outline pb-2">
            <h2 className="font-title text-title-md text-light-on-surface">
              {b.href ? (
                <Link href={b.href} className="hover:text-primary">
                  {b.title}
                </Link>
              ) : (
                b.title
              )}
            </h2>
            <span className="text-caption text-light-on-surface-subtle shrink-0">{b.author}</span>
          </div>
          <div className="flex flex-col gap-gutter-sm pl-4 border-l-2 border-primary">
            {b.entries.map((e) => (
              <div key={e.key ?? e.text} className="flex items-start gap-2">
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
