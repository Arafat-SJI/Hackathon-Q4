import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import { demoSessionA, demoSteps } from "@/data/global";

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

/** Guided demo: Session A record vs Session B recall (Stitch screen 25). */
export default function DemoWalkthrough() {
  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl max-w-6xl w-full mx-auto flex flex-col gap-gutter-xl">
      <nav aria-label="Demo steps" className="grid grid-cols-2 sm:grid-cols-5 gap-gutter-sm">
        {demoSteps.map((s) => (
          <Step key={s.label} step={s} />
        ))}
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
        <section className="bg-light-surface border border-light-outline rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <Badge tone="primary" className="px-2.5! py-1!">
              Session A · Ended
            </Badge>
            <span className="text-caption text-light-on-surface-subtle">Dr. Karim Ahmed</span>
          </div>
          <h2 className="font-title text-title-lg text-light-on-surface">{demoSessionA.facts}</h2>
          <ul className="flex flex-col gap-gutter-xs text-body-md">
            {demoSessionA.items.map((i) => (
              <li key={i.category} className="flex flex-wrap items-center gap-2">
                <Badge tone={i.tone} size="sm">
                  {i.category}
                </Badge>
                {i.text}
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-ai-surface border border-ai-border rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <Badge tone="accent" className="px-2.5! py-1!">
              Session B · Active Recall
            </Badge>
            <span className="text-caption text-on-ai-surface">Nurse Sadia Islam</span>
          </div>
          <div className="p-3 rounded bg-light-surface border border-ai-border text-body-md text-light-on-surface">
            &ldquo;Does Ayesha have any allergies and why was her medication changed?&rdquo;
          </div>
          <div className="flex flex-col gap-gutter-xs text-body-md text-on-ai-surface">
            <p>
              Yes — Ayesha has a verified Penicillin allergy (rash in 2024) <span className={CITE}>[M2]</span>. Dr.
              Karim switched her from Amoxicillin to Azithromycin <span className={CITE}>[M1]</span>, with a BP
              follow-up assigned to you in 2 weeks <span className={CITE}>[M3]</span>.
            </p>
          </div>
          <div className="flex items-center gap-2 text-success text-label-md pt-2 border-t border-ai-border">
            <Icon name="check-circle-2" className="w-4 h-4" />
            <span>All 3 clinical facts recalled with verified citations</span>
          </div>
        </section>
      </div>

      <div className="flex items-center justify-between gap-gutter-sm">
        <Button variant="action-outline">Back</Button>
        <Button variant="primary-lg">
          View verification results
        </Button>
      </div>
    </main>
  );
}
