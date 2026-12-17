import Link from "next/link";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";

const TABS = [
  { key: "overview", label: "Overview", path: "" },
  { key: "notes", label: "Notes", path: "/notes" },
  { key: "memory", label: (p) => `Memory (${p.memoryCount})`, path: "/memory" },
  { key: "timeline", label: "Timeline", path: "/timeline" },
  { key: "chat", label: "Copilot", path: "/chat" },
  { key: "follow-ups", label: (p) => `Follow-ups (${p.followUpCount})`, path: "/follow-ups" },
];

/**
 * Persistent patient context: allergy alert, identity, quick actions and the
 * scrollable tab strip (Stitch screen 10).
 */
export default function PatientHeader({ patient, active = "overview", showAllergyBanner = true }) {
  const base = `/patients/${patient.id}`;
  return (
    <section
      aria-label="Patient context"
      className="bg-light-surface border-b border-light-outline px-gutter-md lg:px-gutter-lg pt-gutter-lg"
    >
      <div className="max-w-7xl mx-auto flex flex-col gap-gutter-md">
        {patient.allergyBanner && showAllergyBanner ? (
          <div
            role="alert"
            className="flex items-center justify-between gap-gutter-sm px-gutter-md py-2.5 rounded-md bg-danger-container border border-danger/30 text-on-danger-container"
          >
            <div className="flex items-center gap-gutter-sm">
              <Icon name="alert-triangle" className="w-4 h-4 text-danger shrink-0" />
              <span className="text-label-lg">{patient.allergyBanner}</span>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-light-surface text-danger text-label-sm">
              {patient.allergiesVerified ? "Verified" : "Unverified"}
            </span>
          </div>
        ) : null}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <Avatar person={patient} size="lg" />
            <div>
              <div className="flex items-center gap-gutter-sm flex-wrap">
                <h1 className="font-headline text-headline-lg text-light-on-surface">{patient.name}</h1>
                <span className="font-mono text-mono-sm px-2 py-0.5 rounded bg-light-surface-subtle text-light-on-surface-subtle">
                  {patient.code}
                </span>
              </div>
              <p className="text-body-md text-light-on-surface-subtle">
                {typeof patient.age === "number" ? `${patient.age} years old` : "Age not recorded"} · {patient.sexLabel} · Primary: {patient.doctor}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-gutter-sm">
            <Button variant="action-primary" icon="file-plus" href={`${base}/notes/new`}>
              Add visit note
            </Button>
            <Button variant="ai" icon="sparkles" iconClassName="w-4 h-4 text-accent" href={`${base}/chat`}>
              Ask copilot
            </Button>
          </div>
        </div>

        <div role="tablist" aria-label="Patient sections" className="flex items-center gap-gutter-xs overflow-x-auto">
          {TABS.map((tab) => {
            const selected = tab.key === active;
            const label = typeof tab.label === "function" ? tab.label(patient) : tab.label;
            return (
              <Link
                key={tab.key}
                href={`${base}${tab.path}`}
                role="tab"
                aria-selected={selected}
                className={`px-4 py-2.5 min-h-[44px] border-b-2 text-label-lg whitespace-nowrap ${
                  selected
                    ? "border-primary text-primary"
                    : "border-transparent text-light-on-surface-subtle hover:text-light-on-surface"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
