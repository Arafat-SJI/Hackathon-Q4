import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import { patients } from "@/data/patients";

export const metadata = { title: "Welcome · Clinic Decision Memory" };

const steps = [
  { label: "1. Your profile", done: true },
  { label: "2. Your clinic", done: true },
  { label: "3. Memory rules", done: false },
];

const preferences = [
  {
    title: "Require review before extracted facts become active memory",
    hint: "Recommended: staff verify AI-extracted facts before Copilot cites them.",
    locked: false,
  },
  {
    title: "Show allergy banner on every patient page",
    hint: "Keeps verified drug allergies pinned above tabs and Copilot chat.",
    locked: false,
  },
  {
    title: "Include forgotten items in audit log",
    hint: "Always enabled for clinical accountability and traceability.",
    locked: true,
  },
];

export default function OnboardingPage() {
  const names = patients.map((p) => p.name);
  const sampleList = `${names.slice(0, -1).join(", ")}, and ${names.at(-1)}`;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-gutter-md lg:p-gutter-xl">
      <div className="w-full max-w-2xl bg-light-surface border border-light-outline rounded-lg p-gutter-lg lg:p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
        <div className="flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <span className="w-9 h-9 shrink-0 rounded bg-gradient-to-br from-primary via-cyan-accent to-accent text-on-primary flex items-center justify-center">
              <Icon name="brain-circuit" className="w-5 h-5" />
            </span>
            <span className="font-title text-title-md text-light-on-surface">Welcome to Clinic Decision Memory</span>
          </div>
          <span className="text-label-sm text-light-on-surface-subtle whitespace-nowrap">Step 3 of 3</span>
        </div>

        <div className="grid grid-cols-3 gap-gutter-sm">
          {steps.map((step) =>
            step.done ? (
              <div key={step.label} className="p-3 rounded-md bg-success-container text-on-success-container flex items-center gap-2">
                <Icon name="check-circle-2" className="w-4 h-4 shrink-0" />
                <span className="text-label-sm">{step.label}</span>
              </div>
            ) : (
              <div key={step.label} className="p-3 rounded-md bg-primary text-on-primary flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-light-surface text-primary text-label-sm flex items-center justify-center shrink-0">
                  3
                </span>
                <span className="text-label-sm">{step.label.slice(3)}</span>
              </div>
            ),
          )}
        </div>

        <div className="flex flex-col gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-md text-light-on-surface">Memory preferences</h1>
            <p className="text-body-md text-light-on-surface-subtle">
              Configure how extracted facts are verified and displayed across patient charts.
            </p>
          </div>
          <div className="flex flex-col gap-gutter-sm">
            {preferences.map((pref) => (
              <label
                key={pref.title}
                className={`p-gutter-md rounded-md border border-light-outline ${
                  pref.locked ? "bg-light-surface-subtle" : "bg-light-background cursor-pointer"
                } flex items-center justify-between gap-gutter-md`}
              >
                <div>
                  <p className="text-label-lg text-light-on-surface">{pref.title}</p>
                  <p className="text-caption text-light-on-surface-subtle">{pref.hint}</p>
                </div>
                <input
                  type="checkbox"
                  defaultChecked
                  disabled={pref.locked}
                  className="rounded text-primary focus:ring-primary shrink-0"
                />
              </label>
            ))}
          </div>
          <div className="p-gutter-md rounded-md bg-ai-surface border border-ai-border flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
            <div>
              <p className="text-label-lg text-on-ai-surface">Start with realistic sample patients?</p>
              <p className="text-caption text-on-ai-surface/80">Loads {sampleList}.</p>
            </div>
            <button
              type="button"
              className="px-3.5 py-2 min-h-10 rounded bg-light-surface border border-ai-border text-accent text-label-md shrink-0"
            >
              Load sample demo patients
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between pt-gutter-sm border-t border-light-outline">
          <Button variant="outline-md" href="/signup">
            Back
          </Button>
          <Button variant="primary-lg" href="/dashboard" className="px-6">
            Finish &amp; open Dashboard
          </Button>
        </div>
      </div>
    </div>
  );
}
