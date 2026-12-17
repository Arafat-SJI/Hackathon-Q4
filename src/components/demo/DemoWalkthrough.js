import Link from "next/link";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import {
  DemoResetForm,
  EndSessionButton,
  SessionAControls,
  SessionBControls,
  StartDemoButton,
} from "@/components/demo/DemoControls";

const CITE = "font-mono text-mono-sm bg-light-surface px-1 rounded";

function Step({ step }) {
  if (step.state === "done") {
    return (
      <div className="p-3 rounded-lg bg-success-container border border-success/30 text-on-success-container flex items-center gap-2">
        <Icon name="check-circle-2" className="w-4 h-4 shrink-0" />
        <span className="text-label-sm">{step.label}</span>
      </div>
    );
  }
  const current = step.state === "current";
  return (
    <div
      aria-current={current ? "step" : undefined}
      className={`p-3 rounded-lg flex items-center gap-2 ${
        current
          ? "bg-primary text-on-primary shadow-sm"
          : "bg-light-surface border border-light-outline text-light-on-surface-subtle"
      }`}
    >
      <span
        className={`w-5 h-5 rounded-full text-label-sm flex items-center justify-center shrink-0 ${
          current ? "bg-light-surface text-primary" : "bg-light-surface-subtle"
        }`}
      >
        {step.n}
      </span>
      <span className="text-label-sm">{step.label}</span>
    </div>
  );
}

function AnswerParts({ parts, citations, patientId }) {
  const byCite = new Map(citations.map((c) => [c.cite, c]));
  return parts.map((p, i) => {
    if (typeof p === "string") return <span key={i}>{p}</span>;
    const c = byCite.get(p.cite);
    return (
      <Link
        key={i}
        href={`/patients/${patientId}/memory/${p.memory_id}`}
        title={c?.text}
        className={`${CITE} hover:text-primary`}
      >
        [{p.cite}]
      </Link>
    );
  });
}

/** Guided demo: Session A record vs Session B recall (Stitch screen 25). `state` from getDemoState(). */
export default function DemoWalkthrough({ state }) {
  const { patient, stage, memory = [], answer, audit = [] } = state;
  const recorded = Boolean(state.note);
  const citations = answer?.citations ?? [];

  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl max-w-6xl w-full mx-auto flex flex-col gap-gutter-xl">
      <DemoResetForm needsConfirm={stage !== "reset"} />
      <nav aria-label="Demo steps" className="grid grid-cols-2 sm:grid-cols-5 gap-gutter-sm">
        {state.steps.map((s) => (
          <Step key={s.label} step={s} />
        ))}
      </nav>

      {state.blocked ? (
        <p className="text-body-md text-danger">
          Patient code P-0012 belongs to a real patient in this clinic, so the demo is disabled here.
        </p>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
        <section className="bg-light-surface border border-light-outline rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <Badge tone="primary" className="px-2.5! py-1!">
              {state.sessionA ? `Session A · ${state.sessionA.ended ? "Ended" : "Active"}` : "Session A · Not started"}
            </Badge>
            <span className="text-caption text-light-on-surface-subtle">
              {state.sessionA?.by ?? (patient ? `${patient.name} · ${patient.code}` : "Ayesha Rahman · P-0012")}
            </span>
          </div>
          <h2 className="font-title text-title-lg text-light-on-surface">
            {recorded ? `${memory.length} structured facts saved to Supabase` : "Consultation note → approved memory"}
          </h2>
          {recorded ? (
            <ul className="flex flex-col gap-gutter-xs text-body-md">
              {memory.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center gap-2">
                  <Badge tone={i.tone} size="sm">
                    {i.category}
                  </Badge>
                  <Link href={i.href} className="hover:text-primary">
                    {i.text}
                  </Link>
                  <span className="font-mono text-mono-sm text-light-on-surface-subtle">[{i.cite}]</span>
                  {i.status !== "active" ? (
                    <Badge tone="neutral" size="sm">
                      {i.status}
                    </Badge>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-body-md text-light-on-surface-subtle">&ldquo;{state.noteText}&rdquo;</p>
          )}
          {state.note ? (
            <p className="text-caption text-light-on-surface-subtle">
              {state.note.stored ? "Stored extraction used (0 AI tokens)." : "Extracted with live AI."}{" "}
              <Link href={state.note.href} className="text-primary hover:underline">
                Open source note
              </Link>
            </p>
          ) : null}
          {stage === "reset" && !state.blocked ? <StartDemoButton /> : null}
          {stage === "session_a" ? <SessionAControls aiReady={state.aiReady} /> : null}
          {stage === "end" && state.sessionA ? <EndSessionButton sessionId={state.sessionA.id} /> : null}
        </section>

        <section className="bg-ai-surface border border-ai-border rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <Badge tone="accent" className="px-2.5! py-1!">
              Session B · Active Recall
            </Badge>
            <span className="text-caption text-on-ai-surface">
              {state.sessionB?.title?.replace(/^Session B · /, "") ?? "New session, no shared chat"}
            </span>
          </div>
          <div className="p-3 rounded bg-light-surface border border-ai-border text-body-md text-light-on-surface">
            &ldquo;{state.question}&rdquo;
          </div>
          {answer ? (
            <>
              <div className="flex flex-col gap-gutter-xs text-body-md text-on-ai-surface">
                <p>
                  <AnswerParts parts={answer.parts} citations={citations} patientId={patient.id} />
                </p>
              </div>
              <div className="flex items-center gap-2 text-success text-label-md pt-2 border-t border-ai-border">
                <Icon name="check-circle-2" className="w-4 h-4" />
                <span>
                  {citations.length
                    ? `${citations.length} clinical facts recalled with verified citations`
                    : "No recorded memory answered the question"}
                  {answer.live ? " (live AI)" : " (retrieved-memory mode, 0 AI tokens)"}
                </span>
              </div>
            </>
          ) : stage === "session_b" || stage === "end" ? (
            <SessionBControls aiReady={state.aiReady} enabled={stage === "session_b"} />
          ) : (
            <p className="text-body-md text-on-ai-surface">Record Session A and end it to start a fresh session here.</p>
          )}
        </section>
      </div>

      {stage === "results" ? (
        <section
          id="results"
          aria-label="Verification results"
          className="bg-light-surface border border-light-outline rounded-lg p-gutter-lg shadow-sm grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg scroll-mt-24"
        >
          <div className="flex flex-col gap-gutter-xs">
            <h3 className="font-title text-title-md text-light-on-surface">Persisted memory</h3>
            <p className="text-caption text-light-on-surface-subtle">
              {memory.filter((m) => m.status === "active").length} active facts from Session A, stored in memory_items.
            </p>
            <Link href={`/patients/${patient.id}/memory`} className="text-label-md text-primary hover:underline">
              Open Memory Panel
            </Link>
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <h3 className="font-title text-title-md text-light-on-surface">Citations in Session B</h3>
            <ul className="flex flex-col gap-1 text-body-md">
              {citations.map((c) => (
                <li key={c.cite}>
                  <span className={CITE}>[{c.cite}]</span> {c.text}
                </li>
              ))}
            </ul>
            {state.sessionB ? (
              <Link href={state.sessionB.href} className="text-label-md text-primary hover:underline">
                Open Session B
              </Link>
            ) : null}
          </div>
          <div className="flex flex-col gap-gutter-xs">
            <h3 className="font-title text-title-md text-light-on-surface">Audit entries</h3>
            <ul className="flex flex-col gap-1 text-caption text-light-on-surface-subtle max-h-64 overflow-y-auto">
              {audit.map((a) => (
                <li key={a.id}>
                  <span className="font-mono">{a.action}</span> · {a.summary} · {a.actor}, {a.time}
                </li>
              ))}
            </ul>
            <Link href={`/audit?patient_id=${patient.id}&range=today`} className="text-label-md text-primary hover:underline">
              Open audit log
            </Link>
          </div>
        </section>
      ) : null}

      <div className="flex items-center justify-between gap-gutter-sm">
        <Button variant="action-outline" href="/dashboard">
          Back
        </Button>
        {stage === "results" ? (
          <Button variant="primary-lg" href="#results">
            View verification results
          </Button>
        ) : (
          <Button variant="primary-lg" disabled>
            View verification results
          </Button>
        )}
      </div>
    </main>
  );
}
