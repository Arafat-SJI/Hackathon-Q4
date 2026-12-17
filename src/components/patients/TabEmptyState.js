import Button from "@/components/ui/Button";

/** Empty state for a patient sub-page that has nothing to show yet. */
export default function TabEmptyState({ patient, title, children }) {
  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-lg max-w-3xl w-full mx-auto">
      <div className="bg-light-surface border border-light-outline rounded-lg p-gutter-xl shadow-sm flex flex-col items-center gap-gutter-sm text-center">
        <p className="font-mono text-mono-sm text-light-on-surface-subtle">
          {patient.name} · {patient.code}
        </p>
        <h1 className="font-title text-title-md text-light-on-surface">{title}</h1>
        <p className="text-body-md text-light-on-surface-subtle">{children}</p>
        <Button href={`/patients/${patient.id}`} variant="outline-md">
          Back to overview
        </Button>
      </div>
    </main>
  );
}
