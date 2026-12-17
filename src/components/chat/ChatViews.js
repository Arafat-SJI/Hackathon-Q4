"use client";

import { Fragment, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import StarBorder from "@/components/reactbits/StarBorder";
import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";
import Icon from "@/components/ui/Icon";
import { requestJson } from "@/lib/client/api";

/** Renders an answer made of strings and { cite, href } chips (links to the memory item). */
function Answer({ parts, chipClass }) {
  return parts.map((p, i) =>
    typeof p === "string" ? (
      <span key={i}>{p}</span>
    ) : (
      <Link key={i} href={p.href} className={chipClass} title={`Open memory item ${p.cite}`}>
        [{p.cite}]
      </Link>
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
    <Link
      href={m.href}
      className="p-2.5 rounded bg-light-surface border border-light-outline flex flex-col gap-1 hover:border-primary"
    >
      <Badge tone={m.tone} className="self-start">
        [{m.cite}] {m.category}
      </Badge>
      <p className="text-caption text-light-on-surface">{m.text}</p>
    </Link>
  );
}

function Sources({ sources }) {
  if (!sources.length) return null;
  return (
    <div className="pt-2 border-t border-ai-border flex flex-col gap-1">
      <span className="text-label-sm text-on-ai-surface">Sources</span>
      {sources.map((s) => (
        <p key={s.key} className="text-caption text-on-ai-surface">
          <Link href={s.href} className="hover:underline">
            {s.text}
          </Link>
          {s.noteHref ? (
            <>
              {" · "}
              <Link href={s.noteHref} className="text-accent hover:underline">
                Source note
              </Link>
            </>
          ) : null}
          {s.inactive ? " · no longer active" : null}
        </p>
      ))}
    </div>
  );
}

/** Desktop answer card for one exchange. */
function DesktopAnswer({ e }) {
  const [open, setOpen] = useState(false);
  return (
    <article className="bg-ai-surface border border-ai-border rounded-lg p-gutter-md shadow-sm flex flex-col gap-gutter-sm">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-accent text-label-md">
          <Icon name="sparkles" className="w-4 h-4" />
          <span>Clinic Copilot</span>
        </span>
        <span className="text-caption text-on-ai-surface/80">
          Cited {e.cited} {e.cited === 1 ? "item" : "items"}
        </span>
      </div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="px-3 py-2 rounded bg-light-surface/80 border border-ai-border text-caption text-on-ai-surface flex items-center justify-between text-left"
      >
        <span>Memory retrieved for this answer ({e.retrievedCount} items)</span>
        <Icon name="chevron-down" className={`w-4 h-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open ? (
        <div className="flex flex-col gap-gutter-xs">
          {e.retrieved.map((m) => (
            <RetrievedCard key={m.memoryId} m={m} />
          ))}
        </div>
      ) : null}
      <p className="text-body-md text-on-ai-surface">
        <Answer parts={e.answer} chipClass={`inline-flex items-center ${CHIP}`} />
      </p>
      <Sources sources={e.sources} />
    </article>
  );
}

/** Ask box state shared by the mobile and desktop inputs. */
function useAsk({ patientId, sessionId, ended }) {
  const router = useRouter();
  const pathname = usePathname();
  const [sending, setSending] = useState(false);
  const [question, setQuestion] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [isPending, startTransition] = useTransition();

  async function ask(text) {
    const q = String(text ?? "").trim();
    if (!q || sending || ended) return;
    setSending(true);
    setQuestion(q);
    setError("");
    setNotice("");
    const result = await requestJson(`/api/patients/${patientId}/chat`, {
      method: "POST",
      body: { session_id: sessionId, question: q },
    });
    setSending(false);
    if (!result.ok) {
      setError(result.error.message);
      setQuestion("");
      return;
    }
    if (result.data.reused) setNotice("Same question as earlier in this session; reused the saved answer.");
    startTransition(() => {
      if (result.data.session_id !== sessionId) router.replace(`${pathname}?session=${result.data.session_id}`, { scroll: false });
      else router.refresh();
    });
  }

  const busy = sending || isPending;
  return { ask, busy, pendingQuestion: busy ? question : "", error, notice };
}

function AskInput({ ask, busy, ended, mobile = false }) {
  const inputRef = useRef(null);
  function submit(event) {
    event.preventDefault();
    const value = inputRef.current?.value ?? "";
    if (!value.trim()) return;
    ask(value);
    inputRef.current.value = "";
  }
  const placeholder = ended
    ? "This session has ended. Start a new session to ask more."
    : mobile
      ? "Ask about patient memory…"
      : "Ask about this patient's history, allergies, medications, or past decisions…";
  return (
    <form
      onSubmit={submit}
      className={
        mobile
          ? "flex items-center gap-2 p-1.5 rounded-lg bg-light-surface border border-light-outline-strong"
          : "flex items-center gap-gutter-sm p-2 rounded-lg bg-light-surface/90 backdrop-blur-md border border-light-outline-strong shadow-sm"
      }
    >
      <input
        ref={inputRef}
        type="text"
        maxLength={500}
        disabled={ended}
        aria-label={mobile ? "Ask copilot" : "Ask about this patient"}
        placeholder={placeholder}
        className={`flex-1 min-w-0 border-0 bg-transparent text-body-md ${mobile ? "" : "text-light-on-surface "}focus:ring-0 focus:outline-none px-2`}
      />
      <button
        type="submit"
        disabled={busy || ended}
        aria-label={mobile ? "Send" : "Send message"}
        className={
          mobile
            ? "w-10 h-10 rounded bg-primary text-on-primary flex items-center justify-center shrink-0 disabled:opacity-60"
            : "inline-flex items-center justify-center w-10 h-10 rounded bg-primary text-on-primary hover:opacity-95 disabled:opacity-60"
        }
      >
        <Icon name={busy ? "loader-2" : "send"} className={`w-4 h-4 ${busy ? "animate-spin" : ""}`} />
      </button>
    </form>
  );
}

function useEndSession(sessionId, patientBase) {
  const router = useRouter();
  const [ending, setEnding] = useState(false);
  const [error, setError] = useState("");
  async function end() {
    if (!sessionId || ending) return;
    setEnding(true);
    const result = await requestJson(`/api/chat/sessions/${sessionId}/end`, { method: "POST" });
    setEnding(false);
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    router.push(`${patientBase}/chat/${sessionId}`);
    router.refresh();
  }
  return { end, ending, error };
}

function Status({ error, notice }) {
  if (error) {
    return (
      <p role="alert" className="text-caption text-danger">
        {error}
      </p>
    );
  }
  if (notice) {
    return (
      <p role="status" className="text-caption text-light-on-surface-subtle">
        {notice}
      </p>
    );
  }
  return null;
}

/**
 * Copilot workspace: sessions, conversation, retrieved memory (Stitch screen 19).
 * `chat` = { sessions, sessionId, sessionTitle, ended, exchanges, quick } from lib/db/chat.
 */
export function ChatWorkspace({ patient, chat }) {
  const base = `/patients/${patient.id}`;
  const { ask, busy, pendingQuestion, error, notice } = useAsk({
    patientId: patient.id,
    sessionId: chat.sessionId,
    ended: chat.ended,
  });
  const { end, ending, error: endError } = useEndSession(chat.sessionId, base);
  const latest = chat.exchanges.at(-1);
  const retrieved = latest?.retrieved ?? [];
  const canEnd = chat.sessionId && !chat.ended;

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
                  {patient.code} · {chat.sessionTitle.split(" — ")[0]}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {canEnd ? (
                <button
                  type="button"
                  onClick={end}
                  disabled={ending}
                  className="px-2.5 py-1.5 rounded border border-light-outline text-label-sm text-light-on-surface-subtle"
                >
                  End
                </button>
              ) : (
                <Link
                  href={`${base}/chat?new=1`}
                  className="px-2.5 py-1.5 rounded border border-light-outline text-label-sm text-light-on-surface-subtle"
                >
                  New
                </Link>
              )}
              <Link
                href={`${base}/memory`}
                className="px-2.5 py-1.5 rounded border border-light-outline text-label-sm text-primary"
              >
                Memory ({latest?.retrievedCount ?? 0})
              </Link>
            </div>
          </div>
          <AllergyPill patient={patient} className="flex px-2.5 py-1 rounded" />
        </header>

        <main className="flex-1 p-gutter-md pb-40 flex flex-col gap-gutter-md">
          <div className="self-center inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface border border-primary/40 text-label-sm text-primary">
            <Icon name="shield-check" className="w-3.5 h-3.5" />
            <span>Memory checked before answering</span>
          </div>
          {!chat.exchanges.length && !pendingQuestion ? (
            <p className="text-center text-caption text-light-on-surface-subtle">
              Ask about allergies, medications or past decisions. Answers cite saved memory only.
            </p>
          ) : null}
          {chat.exchanges.map((e) => (
            <Fragment key={e.id}>
              <div className="self-end max-w-[85%] px-3.5 py-2.5 rounded-lg bg-primary text-on-primary text-body-md">
                {e.question}
              </div>
              <article className="bg-ai-surface border border-ai-border rounded-lg p-gutter-md flex flex-col gap-gutter-sm">
                <div className="flex items-center gap-1.5 text-accent text-label-sm">
                  <Icon name="sparkles" className="w-4 h-4" />
                  <span>Clinic Copilot</span>
                </div>
                <p className="text-body-md text-on-ai-surface">
                  <Answer parts={e.mobileAnswer} chipClass={CHIP} />
                </p>
                <div className="flex flex-wrap gap-1 pt-1">
                  {e.used.map((m) => (
                    <Link key={m.memoryId} href={m.href}>
                      <Badge tone={m.tone}>
                        [{m.cite}] {m.category}
                      </Badge>
                    </Link>
                  ))}
                </div>
              </article>
            </Fragment>
          ))}
          {pendingQuestion ? (
            <>
              <div className="self-end max-w-[85%] px-3.5 py-2.5 rounded-lg bg-primary text-on-primary text-body-md">
                {pendingQuestion}
              </div>
              <p role="status" className="text-caption text-light-on-surface-subtle">
                Checking memory…
              </p>
            </>
          ) : null}
          <Status error={error || endError} notice={notice} />
        </main>

        <div className="fixed bottom-16 left-0 right-0 z-30 px-gutter-md py-2 bg-light-background/95 backdrop-blur-md border-t border-light-outline">
          <AskInput ask={ask} busy={busy} ended={chat.ended} mobile />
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
            <Link
              href={`${base}/chat?new=1`}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 min-h-[44px] rounded bg-primary text-on-primary text-label-lg"
            >
              <Icon name="plus" className="w-4 h-4" />
              <span>New session</span>
            </Link>
            {canEnd ? (
              <button
                type="button"
                onClick={end}
                disabled={ending}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 min-h-10 rounded border border-light-outline-strong bg-light-surface text-label-md text-light-on-surface disabled:opacity-60"
              >
                {ending ? "Ending…" : "End session"}
              </button>
            ) : null}
            <div className="flex flex-col gap-1.5 pt-2">
              {!chat.sessions.length ? (
                <p className="text-caption text-light-on-surface-subtle">No saved sessions yet.</p>
              ) : null}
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

              {!chat.exchanges.length && !pendingQuestion ? (
                <p className="text-center text-caption text-light-on-surface-subtle">
                  Ask about this patient&apos;s allergies, medications or past decisions. Answers cite saved memory
                  only; nothing is sent until you press send.
                </p>
              ) : null}

              {chat.exchanges.map((e) => (
                <Fragment key={e.id}>
                  <div className="self-end max-w-[85%] px-4 py-3 rounded-lg bg-primary text-on-primary text-body-md shadow-sm">
                    {e.question}
                  </div>
                  <DesktopAnswer e={e} />
                </Fragment>
              ))}

              {pendingQuestion ? (
                <>
                  <div className="self-end max-w-[85%] px-4 py-3 rounded-lg bg-primary text-on-primary text-body-md shadow-sm">
                    {pendingQuestion}
                  </div>
                  <p role="status" className="text-caption text-light-on-surface-subtle inline-flex items-center gap-1.5">
                    <Icon name="loader-2" className="w-3.5 h-3.5 animate-spin" />
                    Checking memory…
                  </p>
                </>
              ) : null}
              {chat.ended ? (
                <p role="status" className="text-caption text-light-on-surface-subtle">
                  This session has ended.{" "}
                  <Link href={`${base}/chat?new=1`} className="text-primary hover:underline">
                    Start a new session
                  </Link>
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-gutter-sm pt-gutter-md">
              <Status error={error || endError} notice={notice} />
              <div className="flex flex-wrap gap-1.5">
                {chat.quick.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={busy || chat.ended}
                    onClick={() => ask(q)}
                    className="px-3 py-1.5 rounded-full bg-light-surface border border-light-outline text-label-sm text-light-on-surface-subtle hover:border-primary disabled:opacity-60"
                  >
                    {q}
                  </button>
                ))}
              </div>
              <AskInput ask={ask} busy={busy} ended={chat.ended} />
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
              {!retrieved.length ? (
                <p className="text-caption text-light-on-surface-subtle">
                  Memory used for the latest answer appears here.
                </p>
              ) : null}
              {retrieved.map((m) => (
                <RetrievedCard key={m.memoryId} m={m} />
              ))}
            </div>
          </aside>
        </main>
      </div>
    </>
  );
}

/** Hidden form the top-bar "End session" action submits (form="end-session-form"). */
function EndSessionForm({ sessionId }) {
  const router = useRouter();
  const [error, setError] = useState("");
  async function onSubmit(event) {
    event.preventDefault();
    const result = await requestJson(`/api/chat/sessions/${sessionId}/end`, { method: "POST" });
    if (!result.ok) setError(result.error.message);
    router.refresh();
  }
  return (
    <form id="end-session-form" onSubmit={onSubmit} className="contents">
      {error ? (
        <p role="alert" className="text-caption text-danger">
          {error}
        </p>
      ) : null}
    </form>
  );
}

/** Saved copilot session (Stitch screen 20). */
export function SavedSession({ session }) {
  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
      <section className="lg:col-span-8 flex flex-col gap-gutter-md">
        {!session.ended ? <EndSessionForm sessionId={session.id} /> : null}
        {!session.exchanges.length ? (
          <p className="text-caption text-light-on-surface-subtle">No questions were asked in this session.</p>
        ) : null}
        {session.exchanges.map((e) => (
          <Fragment key={e.id}>
            <div className="self-end max-w-[85%] px-4 py-3 rounded-lg bg-primary text-on-primary text-body-md">
              {e.question}
            </div>
            <article className="bg-ai-surface border border-ai-border rounded-lg p-gutter-md flex flex-col gap-gutter-sm">
              <div className="flex items-center gap-1.5 text-accent text-label-md">
                <Icon name="sparkles" className="w-4 h-4" />
                <span>Clinic Copilot</span>
              </div>
              <p className="text-body-md text-on-ai-surface">
                <Answer parts={e.answer} chipClass={CHIP} />
              </p>
              <Sources sources={e.sources} />
            </article>
          </Fragment>
        ))}
      </section>
      <aside className="lg:col-span-4 bg-light-surface border border-light-outline rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md self-start">
        <h2 className="font-title text-title-md text-light-on-surface">Memory used in this session</h2>
        <div className="flex flex-col gap-gutter-xs">
          {!session.used.length ? (
            <p className="text-caption text-light-on-surface-subtle">No memory items were cited.</p>
          ) : null}
          {session.used.map((m) => (
            <Link
              key={m.memoryId}
              href={m.href}
              className="p-2.5 rounded bg-light-background border border-light-outline hover:border-primary"
            >
              <Badge tone={m.tone}>
                [{m.cite}] {m.category}
              </Badge>
              <p className="text-caption text-light-on-surface mt-1">{m.text}</p>
            </Link>
          ))}
        </div>
      </aside>
    </main>
  );
}
