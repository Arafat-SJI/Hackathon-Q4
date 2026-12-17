import Link from "next/link";
import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";

const FILTERS = [
  ["", "All"],
  ["allergy", "Allergy"],
  ["medication", "Medication"],
  ["decision", "Decision"],
  ["reason", "Reason"],
  ["follow_up", "Follow-up"],
  ["context", "Context"],
];

const qs = (q, category) => {
  const p = new URLSearchParams();
  if (q) p.set("q", q);
  if (category) p.set("category", category);
  const s = p.toString();
  return s ? `/search?${s}` : "/search";
};

/**
 * Cross-patient memory search results (Stitch screen 23).
 * `result` = { q, summary, groups } from searchClinic(); `suggestions` = example terms.
 */
export default function SearchResults({ result, category = "", suggestions = [] }) {
  const { q, groups } = result;
  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-lg max-w-5xl w-full mx-auto flex flex-col gap-gutter-md">
      <div className="flex flex-wrap items-center justify-between gap-x-gutter-md gap-y-1 text-caption text-light-on-surface-subtle">
        <span>{q ? result.summary : "Type a drug, decision or patient name and press Enter."}</span>
        {suggestions.length ? (
          <span>
            Try:{" "}
            {suggestions.map((s, i) => (
              <span key={s}>
                {i ? ", " : ""}
                <Link href={qs(s, category)} className="hover:text-primary hover:underline">
                  &ldquo;{s}&rdquo;
                </Link>
              </span>
            ))}
          </span>
        ) : null}
      </div>

      {q ? (
        <nav aria-label="Filter by category" className="flex flex-wrap gap-1.5">
          {FILTERS.map(([key, label]) => (
            <Link
              key={key || "all"}
              href={qs(q, key)}
              aria-current={category === key ? "page" : undefined}
              className={
                category === key
                  ? "px-3 py-1 rounded-full bg-primary text-on-primary text-label-sm"
                  : "px-3 py-1 rounded-full bg-light-surface border border-light-outline text-label-sm text-light-on-surface-subtle hover:border-primary"
              }
            >
              {label}
            </Link>
          ))}
        </nav>
      ) : null}

      {q && !groups.length ? (
        <section className="bg-light-surface border border-light-outline rounded-lg p-gutter-lg shadow-sm">
          <p className="text-body-md text-light-on-surface">No active memory, notes or patients match &ldquo;{q}&rdquo;.</p>
          <p className="text-caption text-light-on-surface-subtle mt-1">
            Forgotten items are never searched. Try a shorter word or check the spelling.
          </p>
        </section>
      ) : null}

      {groups.map((group) => {
        const { patient } = group;
        return (
          <section
            key={group.patientId}
            className="bg-light-surface border border-light-outline rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between gap-gutter-sm border-b border-light-outline pb-2">
              <Link href={`/patients/${patient.id}`} className="flex items-center gap-2.5 group">
                <Avatar person={patient} size="xs" />
                <div>
                  <h2 className="font-title text-title-md text-light-on-surface group-hover:text-primary">{patient.name}</h2>
                  <p className="font-mono text-mono-sm text-light-on-surface-subtle">{patient.code}</p>
                </div>
              </Link>
              <Link href={`/patients/${patient.id}/memory`} className="text-label-md text-primary hover:underline">
                Open Memory Panel
              </Link>
            </div>
            {!group.items.length ? (
              <p className="text-caption text-light-on-surface-subtle">Patient name or ID matches; no memory matches.</p>
            ) : null}
            <div className="flex flex-col gap-gutter-sm">
              {group.items.map((item) => (
                <div
                  key={item.key}
                  className="p-3 rounded-md bg-light-background border border-light-outline flex flex-col gap-1"
                >
                  <div className="flex items-center gap-2">
                    <Badge tone={item.tone} size="sm">
                      {item.category}
                    </Badge>
                    {item.kind === "memory" ? (
                      <Badge tone={item.verified ? "success" : "warning"} size="sm">
                        {item.verified ? "Verified" : "Unverified"}
                      </Badge>
                    ) : null}
                    {item.cite ? <span className="font-mono text-mono-sm text-light-on-surface-subtle">[{item.cite}]</span> : null}
                  </div>
                  <Link href={item.href} className="text-body-md text-light-on-surface hover:text-primary">
                    {item.parts.map((p, i) =>
                      typeof p === "string" ? (
                        <span key={i}>{p}</span>
                      ) : (
                        <mark key={i} className="bg-primary-light text-on-primary-light px-1 rounded">
                          {p.hit}
                        </mark>
                      ),
                    )}
                  </Link>
                  <span className="text-caption text-light-on-surface-subtle">
                    {item.noteHref ? (
                      <Link href={item.noteHref} className="hover:text-primary hover:underline">
                        {item.source}
                      </Link>
                    ) : (
                      item.source
                    )}
                  </span>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </main>
  );
}
