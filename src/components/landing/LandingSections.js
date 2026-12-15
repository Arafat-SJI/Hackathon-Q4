import Icon from "@/components/ui/Icon";
import SpotCard from "@/components/ui/SpotCard";

const problems = [
  {
    icon: "file-warning",
    tone: "bg-danger-container text-on-danger-container",
    title: "Context scattered across notes and handoffs",
    body: "Allergies, medication switches, and follow-up owners live inside unstructured paragraphs across dozens of visits.",
  },
  {
    icon: "repeat",
    tone: "bg-warning-container text-on-warning-container",
    title: "Same questions asked again and again",
    body: "Patients repeat why a drug was stopped because the clinical rationale wasn't captured as structured memory.",
  },
  {
    icon: "search-x",
    tone: "bg-info-container text-on-info-container",
    title: "Critical facts buried between visits",
    body: "Standard AI chat forgets prior sessions or hallucinates without checking a verified, patient-scoped memory store.",
  },
];

const steps = [
  { n: 1, icon: "file-plus-2", iconTone: "text-primary", title: "Add patient & visit note", body: "Write consultation or handoff notes naturally without rigid forms." },
  { n: 2, icon: "cpu", iconTone: "text-accent", title: "AI extracts structured memory", body: "Pulls allergies, medications, decisions, reasons, follow-ups, and owners." },
  { n: 3, icon: "check-square", iconTone: "text-success", title: "Staff review and verify", body: "Doctors and nurses approve, edit, or resolve conflicts before saving." },
  { n: 4, icon: "sparkles", iconTone: "text-accent", title: "Copilot retrieves before answering", body: "Every answer checks stored patient memory first and cites its sources." },
];

const features = [
  { span: "md:col-span-3", tone: "default", icon: "layers", iconTone: "text-primary", large: true, title: "Structured patient memory", body: "Color-coded categories for allergies, medications, decisions, reasons, follow-ups, and owners." },
  { span: "md:col-span-3", tone: "ai", icon: "sparkles", iconTone: "text-accent", large: true, title: "Memory-first AI answers with citations", body: "Inline [M1], [M2] chips point directly back to verified patient facts and source notes." },
  { span: "md:col-span-2", tone: "default", icon: "sliders-horizontal", iconTone: "text-primary", title: "Editable Memory Panel", body: "Verify, edit, or add facts manually with full version diffs." },
  { span: "md:col-span-2", tone: "default", icon: "eye-off", iconTone: "text-danger", title: "Forget with audit trail", body: "Soft-delete outdated facts from AI retrieval while preserving audit history." },
  { span: "md:col-span-2", tone: "default", icon: "git-commit-horizontal", iconTone: "text-primary", title: "Decision timeline & follow-ups", body: "Chronological view of clinical decisions, reasons, and assigned owners." },
];

const REF = "font-mono text-mono-sm bg-light-surface px-1.5 py-0.5 rounded border border-ai-border";

export function ProblemSection() {
  return (
    <section className="py-section px-gutter-md lg:px-gutter-xl max-w-7xl mx-auto">
      <div className="max-w-2xl mb-gutter-xl">
        <h2 className="font-headline text-headline-lg text-light-on-background mb-gutter-sm">
          Why clinical context gets lost between visits
        </h2>
        <p className="text-body-lg text-light-on-surface-subtle">
          Busy clinics rely on fragmented notes and memory. Critical reasoning disappears when staff rotate.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
        {problems.map((item) => (
          <SpotCard key={item.title} className="p-gutter-lg flex flex-col gap-gutter-sm">
            <span className={`w-10 h-10 rounded ${item.tone} flex items-center justify-center`}>
              <Icon name={item.icon} className="w-5 h-5" />
            </span>
            <h3 className="font-title text-title-lg text-light-on-surface">{item.title}</h3>
            <p className="text-body-md text-light-on-surface-subtle">{item.body}</p>
          </SpotCard>
        ))}
      </div>
    </section>
  );
}

export function HowItWorks() {
  return (
    <section id="how-it-works" className="py-section px-gutter-md lg:px-gutter-xl bg-light-surface border-y border-light-outline">
      <div className="max-w-7xl mx-auto">
        <div className="max-w-2xl mb-gutter-xl">
          <h2 className="font-headline text-headline-lg text-light-on-background mb-gutter-sm">
            How Clinic Decision Memory works
          </h2>
          <p className="text-body-lg text-light-on-surface-subtle">
            Four structured steps turn natural visit notes into auditable, citation-backed clinical memory.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
          {steps.map((step) => (
            <div
              key={step.n}
              className="flex flex-col gap-gutter-sm p-gutter-lg rounded-lg bg-light-background border border-light-outline"
            >
              <div className="flex items-center justify-between">
                <span className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center text-label-lg">
                  {step.n}
                </span>
                <Icon name={step.icon} className={`w-5 h-5 ${step.iconTone}`} />
              </div>
              <h3 className="font-title text-title-md text-light-on-surface">{step.title}</h3>
              <p className="text-body-md text-light-on-surface-subtle">{step.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Features() {
  return (
    <section id="features" className="py-section px-gutter-md lg:px-gutter-xl max-w-7xl mx-auto">
      <div className="max-w-2xl mb-gutter-xl">
        <h2 className="font-headline text-headline-lg text-light-on-background mb-gutter-sm">
          Built for clinical trust and speed
        </h2>
        <p className="text-body-lg text-light-on-surface-subtle">
          Every memory item is structured, editable, and linked to its original visit note.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-6 gap-gutter-lg">
        {features.map((f) => {
          const ai = f.tone === "ai";
          return (
            <div key={f.title} className={f.span}>
              <SpotCard tone={f.tone} className="h-full p-gutter-lg flex flex-col gap-gutter-sm">
                <Icon name={f.icon} className={`w-5 h-5 ${f.iconTone}`} />
                <h3
                  className={`font-title ${f.large ? "text-title-lg" : "text-title-md"} ${
                    ai ? "text-on-ai-surface" : "text-light-on-surface"
                  }`}
                >
                  {f.title}
                </h3>
                <p className={`text-body-md ${ai ? "text-on-ai-surface" : "text-light-on-surface-subtle"}`}>{f.body}</p>
              </SpotCard>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function DemoProof() {
  return (
    <section id="demo-proof" className="py-section px-gutter-md lg:px-gutter-xl bg-light-surface border-t border-light-outline">
      <div className="max-w-7xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-gutter-xl">
          <h2 className="font-headline text-headline-lg text-light-on-background mb-gutter-sm">
            Editable. Verifiable. Auditable.
          </h2>
          <p className="text-body-lg text-light-on-surface-subtle">
            Watch how memory recorded by Dr. Karim in Session A is recalled accurately by Nurse Sadia in Session B.
          </p>
        </div>
        <div id="trust" className="grid grid-cols-1 lg:grid-cols-11 gap-gutter-lg items-center">
          <div className="lg:col-span-5 bg-light-background border border-light-outline rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="px-2.5 py-1 rounded-full bg-primary-light text-on-primary-light text-label-sm">
                Session A — Record
              </span>
              <span className="text-caption text-light-on-surface-subtle">Dr. Karim Ahmed</span>
            </div>
            <p className="text-body-md text-light-on-surface">
              Recorded consultation note for Ayesha Rahman: switched Amoxicillin to Azithromycin due to 2024 Penicillin
              rash; follow-up BP check in 2 weeks.
            </p>
            <div className="flex flex-wrap gap-gutter-xs">
              <span className="px-2.5 py-1 rounded-full bg-cat-allergy-bg text-cat-allergy-text text-label-sm">Allergy: Penicillin</span>
              <span className="px-2.5 py-1 rounded-full bg-cat-decision-bg text-cat-decision-text text-label-sm">Decision: Azithromycin</span>
              <span className="px-2.5 py-1 rounded-full bg-cat-followup-bg text-cat-followup-text text-label-sm">Follow-up: Nurse Sadia</span>
            </div>
          </div>
          <div className="lg:col-span-1 flex justify-center">
            <span className="w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-sm">
              <Icon name="arrow-right" className="w-5 h-5 hidden lg:block" />
              <Icon name="arrow-down" className="w-5 h-5 lg:hidden" />
            </span>
          </div>
          <div className="lg:col-span-5 bg-ai-surface border border-ai-border rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="px-2.5 py-1 rounded-full bg-accent text-on-accent text-label-sm">Session B — Recall</span>
              <span className="text-caption text-on-ai-surface">Nurse Sadia Islam</span>
            </div>
            <p className="text-body-md text-on-ai-surface font-medium">&quot;Why was Ayesha&apos;s antibiotic changed?&quot;</p>
            <p className="text-body-md text-on-ai-surface">
              Switched from Amoxicillin to Azithromycin <span className={REF}>[M1]</span> due to documented Penicillin
              allergy (rash in 2024) <span className={REF}>[M2]</span>.
            </p>
          </div>
        </div>
        <div className="mt-gutter-xl pt-gutter-lg border-t border-light-outline flex flex-wrap items-center justify-center gap-gutter-lg text-label-md text-light-on-surface-subtle">
          <span>Next.js</span>
          <span>·</span>
          <span>Supabase Postgres &amp; Auth</span>
          <span>·</span>
          <span>React Bits UI</span>
          <span>·</span>
          <span>Structured AI Extraction</span>
        </div>
      </div>
    </section>
  );
}

/** Brand strip. The disclaimer itself is rendered once by the root footer. */
export function LandingFooter() {
  return (
    <div className="bg-light-surface-subtle border-t border-light-outline py-gutter-xl px-gutter-md lg:px-gutter-xl">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-gutter-md">
        <span className="font-title text-title-md text-light-on-surface">Clinic Decision Memory</span>
        <div className="text-caption text-light-on-surface-subtle">Hackathon project — SJ Innovation Q4</div>
      </div>
    </div>
  );
}
