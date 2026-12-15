import Link from "next/link";
import StarBorder from "@/components/reactbits/StarBorder";
import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";
import Icon from "@/components/ui/Icon";

/** Renders an answer made of strings and { cite } chips. */
function Answer({ parts, as: Chip = "span", chipClass }) {
  return parts.map((p, i) =>
    typeof p === "string" ? (
      <span key={i}>{p}</span>
    ) : (
      <Chip key={i} {...(Chip === "button" ? { type: "button" } : {})} className={chipClass}>
        [{p.cite}]
      </Chip>
    ),
  );
}

const CHIP = "px-1.5 py-0.5 rounded bg-accent text-on-accent font-mono text-mono-sm";

function AllergyPill({ patient, className = "" }) {
  if (!patient.allergies.length) return null;
  return (
    <div
      role="alert"
      className={`items-center gap-1.5 bg-danger-container text-on-danger-container text-label-sm ${className}`}
    >
      <Icon name="alert-triangle" className="w-3.5 h-3.5 text-danger shrink-0" />
      <span>Allergy: {patient.allergies.join(", ")} (Verified)</span>
    </div>
  );
}

function RetrievedCard({ m }) {
  return (
    <div className="p-2.5 rounded bg-light-surface border border-light-outline flex flex-col gap-1">
      <Badge tone={m.tone} className="self-start">
        [{m.cite}] {m.category}
      </Badge>
      <p className="text-caption text-light-on-surface">{m.text}</p>
    </div>
  );
}

/** Copilot workspace: sessions, conversation, retrieved memory (Stitch screen 19). */
export function ChatWorkspace({ patient, chat }) {
  const base = `/patients/${patient.id}`;
  const active = chat.sessions.find((s) => s.active) ?? chat.sessions[0];
  return (
    <>
      {/* ---------- Mobile (390) ---------- */}
      <div className="md:hidden flex flex-1 flex-col">
        <header className="sticky top-0 z-30 bg-light-surface/90 backdrop-blur-md border-b border-light-outline px-gutter-md py-3 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Avatar person={patient} size="xs" />
              <div>
                <h1 className="font-title text-title-md text-light-on-surface">{patient.name}</h1>
                <p className="font-mono text-mono-sm text-light-on-surface-subtle">
                  {patient.code} · {active.title.split(" — ")[0]}
                </p>
              </div>
            </div>
            <Link
              href={`${base}/memory`}
              className="px-2.5 py-1.5 rounded border border-light-outline text-label-sm text-primary"
            >
              Memory ({chat.retrievedCount})
            </Link>
          </div>
          <AllergyPill patient={patient} className="flex px-2.5 py-1 rounded" />
        </header>

        <main className="flex-1 p-gutter-md pb-40 flex flex-col gap-gutter-md">
          <div className="self-center inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface border border-primary/40 text-label-sm text-primary">
            <Icon name="shield-check" className="w-3.5 h-3.5" />
            <span>Memory checked before answering</span>
          </div>
          <div className="self-end max-w-[85%] px-3.5 py-2.5 rounded-lg bg-primary text-on-primary text-body-md">
            {chat.question}
          </div>
          <article className="bg-ai-surface border border-ai-border rounded-lg p-gutter-md flex flex-col gap-gutter-sm">
            <div className="flex items-center gap-1.5 text-accent text-label-sm">
              <Icon name="sparkles" className="w-4 h-4" />
              <span>Clinic Copilot</span>
            </div>
            <p className="text-body-md text-on-ai-surface">
              <Answer parts={chat.mobileAnswer} chipClass={CHIP} />
            </p>
            <div className="flex flex-wrap gap-1 pt-1">
              {chat.retrieved.slice(0, chat.cited).map((m) => (
                <Badge key={m.cite} tone={m.tone}>
                  [{m.cite}] {m.category}
                </Badge>
              ))}
            </div>
          </article>
        </main>

        <div className="fixed bottom-16 left-0 right-0 z-30 px-gutter-md py-2 bg-light-background/95 backdrop-blur-md border-t border-light-outline">
          <div className="flex items-center gap-2 p-1.5 rounded-lg bg-light-surface border border-light-outline-strong">
            <input
              type="text"
              aria-label="Ask copilot"
              placeholder="Ask about patient memory…"
              className="flex-1 min-w-0 border-0 bg-transparent text-body-md focus:ring-0 focus:outline-none px-2"
            />
            <button
              type="button"
              aria-label="Send"
              className="w-10 h-10 rounded bg-primary text-on-primary flex items-center justify-center shrink-0"
            >
              <Icon name="send" className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ---------- Tablet / desktop (768+) ---------- */}
      <div className="hidden md:flex flex-1 flex-col min-w-0">
        <header className="bg-light-surface border-b border-light-outline px-gutter-md lg:px-gutter-lg py-3 flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <Avatar person={patient} size="sm" />
            <div>
              <h1 className="font-title text-title-md text-light-on-surface">{patient.name} · Copilot</h1>
              <p className="font-mono text-mono-sm text-light-on-surface-subtle">
                {patient.code} · {patient.age} y/o {patient.sexLabel}
              </p>
            </div>
          </div>
          <AllergyPill patient={patient} className="inline-flex px-3 py-1 rounded-full" />
        </header>

        <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 max-w-7xl w-full mx-auto">
          <aside className="hidden lg:flex lg:col-span-3 flex-col gap-gutter-sm border-r border-light-outline bg-light-surface/60 p-gutter-md">
            <button
              type="button"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 min-h-[44px] rounded bg-primary text-on-primary text-label-lg"
            >
              <Icon name="plus" className="w-4 h-4" />
              <span>New session</span>
            </button>
            <div className="flex flex-col gap-1.5 pt-2">
              {chat.sessions.map((s) => (
                <Link
                  key={s.id}
                  href={`${base}/chat/${s.id}`}
                  className={`text-left p-3 rounded-md border ${
                    s.active
                      ? "bg-primary-light/50 border-primary/30"
                      : "hover:bg-light-surface-subtle border-transparent"
                  }`}
                >
                  <p className={`text-label-lg ${s.active ? "text-on-primary-light" : "text-light-on-surface"}`}>
                    {s.title}
                  </p>
                  <p className="text-caption text-light-on-surface-subtle">{s.meta}</p>
                </Link>
              ))}
            </div>
          </aside>

          <section className="lg:col-span-6 flex flex-col justify-between p-gutter-md lg:p-gutter-lg gap-gutter-md">
            <div className="flex flex-col gap-gutter-md">
              <StarBorder
                as="div"
                theme="light"
                radius={9999}
                color="#0f766e"
                textColor="#0f172a"
                className="self-center inline-flex items-center gap-1.5 px-4 py-1.5 text-label-sm"
              >
                <Icon name="shield-check" className="w-4 h-4 text-primary" />
                <span>Memory checked before answering</span>
              </StarBorder>

              <div className="self-end max-w-[85%] px-4 py-3 rounded-lg bg-primary text-on-primary text-body-md shadow-sm">
                {chat.question}
              </div>

              <article className="bg-ai-surface border border-ai-border rounded-lg p-gutter-md shadow-sm flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-accent text-label-md">
                    <Icon name="sparkles" className="w-4 h-4" />
                    <span>Clinic Copilot</span>
                  </span>
                  <span className="text-caption text-on-ai-surface/80">Cited {chat.cited} verified items</span>
                </div>
                <div className="px-3 py-2 rounded bg-light-surface/80 border border-ai-border text-caption text-on-ai-surface flex items-center justify-between">
                  <span>Memory retrieved for this answer ({chat.retrievedCount} items)</span>
                  <Icon name="chevron-down" className="w-4 h-4" />
                </div>
                <p className="text-body-md text-on-ai-surface">
                  <Answer parts={chat.answer} as="button" chipClass={`inline-flex items-center ${CHIP}`} />
                </p>
                <div className="pt-2 border-t border-ai-border flex flex-col gap-1">
                  <span className="text-label-sm text-on-ai-surface">Sources</span>
                  {chat.sources.map((s) => (
                    <p key={s} className="text-caption text-on-ai-surface">
                      {s}
                    </p>
                  ))}
                </div>
              </article>
            </div>

            <div className="flex flex-col gap-gutter-sm pt-gutter-md">
              <div className="flex flex-wrap gap-1.5">
                {chat.quick.map((q) => (
                  <button
                    key={q}
                    type="button"
                    className="px-3 py-1.5 rounded-full bg-light-surface border border-light-outline text-label-sm text-light-on-surface-subtle hover:border-primary"
                  >
                    {q}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-gutter-sm p-2 rounded-lg bg-light-surface/90 backdrop-blur-md border border-light-outline-strong shadow-sm">
                <input
                  type="text"
                  aria-label="Ask about this patient"
                  placeholder="Ask about this patient's history, allergies, medications, or past decisions…"
                  className="flex-1 min-w-0 border-0 bg-transparent text-body-md text-light-on-surface focus:ring-0 focus:outline-none px-2"
                />
                <button
                  type="button"
                  aria-label="Send message"
                  className="inline-flex items-center justify-center w-10 h-10 rounded bg-primary text-on-primary hover:opacity-95"
                >
                  <Icon name="send" className="w-4 h-4" />
                </button>
              </div>
            </div>
          </section>

          <aside className="lg:col-span-3 border-t lg:border-t-0 lg:border-l border-light-outline bg-light-surface/60 p-gutter-md flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-md text-light-on-surface">Retrieved memory</h2>
              <Link href={`${base}/memory`} className="text-label-sm text-primary hover:underline">
                Open Panel
              </Link>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              {chat.retrieved.map((m) => (
                <RetrievedCard key={m.cite} m={m} />
              ))}
            </div>
          </aside>
        </main>
      </div>
    </>
  );
}

/** Saved copilot session (Stitch screen 20). */
export function SavedSession({ session }) {
  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
      <section className="lg:col-span-8 flex flex-col gap-gutter-md">
        <div className="self-end max-w-[85%] px-4 py-3 rounded-lg bg-primary text-on-primary text-body-md">
          {session.question}
        </div>
        <article className="bg-ai-surface border border-ai-border rounded-lg p-gutter-md flex flex-col gap-gutter-sm">
          <div className="flex items-center gap-1.5 text-accent text-label-md">
            <Icon name="sparkles" className="w-4 h-4" />
            <span>Clinic Copilot</span>
          </div>
          <p className="text-body-md text-on-ai-surface">
            <Answer parts={session.answer} chipClass={CHIP} />
          </p>
        </article>
      </section>
      <aside className="lg:col-span-4 bg-light-surface border border-light-outline rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md self-start">
        <h2 className="font-title text-title-md text-light-on-surface">Memory used in this session</h2>
        <div className="flex flex-col gap-gutter-xs">
          {session.used.map((m) => (
            <div key={m.cite} className="p-2.5 rounded bg-light-background border border-light-outline">
              <Badge tone={m.tone}>
                [{m.cite}] {m.category}
              </Badge>
              <p className="text-caption text-light-on-surface mt-1">{m.text}</p>
            </div>
          ))}
        </div>
      </aside>
    </main>
  );
}
