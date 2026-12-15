import Link from "next/link";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Field, Select, TextInput, Textarea, inputClass } from "@/components/ui/Field";
import Icon from "@/components/ui/Icon";
import Marked from "@/components/ui/Marked";

const SECTION = "bg-light-surface border border-light-outline rounded-lg shadow-sm";

/** Visit notes list (Stitch screen 12). */
export function NotesList({ patientId, notes }) {
  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl max-w-5xl w-full mx-auto flex flex-col gap-gutter-md">
      {notes.map((n) => {
        const pending = n.statusTone === "warning";
        return (
          <article key={n.id} className={`${SECTION} p-gutter-lg flex flex-col gap-gutter-sm`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-title text-title-md text-light-on-surface">{n.title}</h2>
                <Badge tone={n.typeTone}>{n.type}</Badge>
              </div>
              <Badge tone={n.statusTone}>{n.status}</Badge>
            </div>
            <p className="text-caption text-light-on-surface-subtle">
              {n.when} · {n.byline}
            </p>
            <p className="text-body-md text-light-on-surface-subtle">{n.preview}</p>
            {pending ? (
              <div className="flex items-center justify-end gap-3 pt-2 border-t border-light-outline text-label-md">
                <Link
                  href={`/patients/${patientId}/notes/${n.id}/review`}
                  className="px-3 py-1.5 rounded bg-primary text-on-primary text-label-sm"
                >
                  Review facts
                </Link>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-light-outline">
                <div className="flex flex-wrap gap-1.5">
                  {n.counts.map((c) => (
                    <Badge key={c.label} tone={c.tone} size="sm">
                      {c.label}
                    </Badge>
                  ))}
                </div>
                <div className="flex items-center gap-3 text-label-md">
                  <Link href={`/patients/${patientId}/notes/${n.id}`} className="text-primary hover:underline">
                    View note
                  </Link>
                  <button type="button" className="text-light-on-surface-subtle hover:text-light-on-surface">
                    Re-run extraction
                  </button>
                </div>
              </div>
            )}
          </article>
        );
      })}
    </main>
  );
}

const CATEGORY_PILLS = [
  ["allergy", "Allergies"],
  ["medication", "Medications"],
  ["decision", "Decisions"],
  ["reason", "Reasons (\u201Cwhy\u201D)"],
  ["followup", "Follow-ups"],
  ["owner", "Owners"],
];

/** Add visit note form and extraction explainer (Stitch screen 13). */
export function NoteForm() {
  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
      <form className={`lg:col-span-7 ${SECTION} p-gutter-lg flex flex-col gap-gutter-md`}>
        <Field label="Note title">
          <TextInput type="text" defaultValue="Respiratory Follow-up & Antibiotic Review" />
        </Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <Field label="Visit date & time">
            <TextInput type="datetime-local" defaultValue="2026-12-15T10:30" />
          </Field>
          <Field label="Note type">
            <Select options={["Consultation", "Follow-up", "Handoff", "Phone / Chat"]} />
          </Field>
        </div>
        <label className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="text-label-md text-light-on-surface">Visit note</span>
            <span className="text-caption text-light-on-surface-subtle">248 characters</span>
          </div>
          <Textarea
            rows={8}
            className={inputClass}
            defaultValue="Patient reports Penicillin allergy causing rash in 2024. Switched antibiotic from Amoxicillin to Azithromycin 500mg daily for 5 days. Continue Lisinopril 10mg. Nurse Sadia to review blood pressure in 2 weeks."
          />
          <span className="text-caption text-light-on-surface-subtle">
            Write naturally. The AI will extract allergies, medications, decisions, reasons, follow-ups, and owners.
          </span>
        </label>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-light-outline">
          <Button variant="outline-md">Save draft</Button>
          <Button variant="primary-lg" icon="sparkles">
            Save and extract memory
          </Button>
        </div>
      </form>

      <aside className="lg:col-span-5 bg-light-surface/85 backdrop-blur-md border border-light-outline rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md self-start">
        <div className="flex items-center gap-2 text-accent">
          <Icon name="sparkles" className="w-5 h-5" />
          <h2 className="font-title text-title-lg text-light-on-surface">What will be extracted</h2>
        </div>
        <p className="text-body-md text-light-on-surface-subtle">
          When you save, our AI extraction pipeline pulls structured facts into 6 clinical categories for your review:
        </p>
        <div className="flex flex-wrap gap-2">
          {CATEGORY_PILLS.map(([tone, label]) => (
            <Badge key={tone} tone={tone} className="px-2.5! py-1!">
              {label}
            </Badge>
          ))}
        </div>
        <div className="p-gutter-md rounded-md bg-ai-surface border border-ai-border flex items-center gap-3 text-on-ai-surface">
          <Icon name="loader-2" className="w-5 h-5 animate-spin text-accent shrink-0" />
          <span className="text-body-md">Ready to read note &amp; extract structured memory…</span>
        </div>
      </aside>
    </main>
  );
}

/** Highlighted note and extracted memory (Stitch screen 14). */
export function NoteDetail({ note }) {
  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
      <section className={`lg:col-span-7 ${SECTION} p-gutter-lg flex flex-col gap-gutter-md`}>
        <div className="flex items-center justify-between">
          <h2 className="font-title text-title-md text-light-on-surface">Original visit note</h2>
          <Badge tone={note.statusTone}>{note.detailStatus}</Badge>
        </div>
        <p className="text-body-lg text-light-on-surface leading-relaxed">
          <Marked segments={note.segments} />
        </p>
      </section>
      <aside className={`lg:col-span-5 ${SECTION} p-gutter-lg flex flex-col gap-gutter-md`}>
        <h2 className="font-title text-title-md text-light-on-surface">
          Extracted memory from this note ({note.extractedCount})
        </h2>
        <div className="flex flex-col gap-gutter-sm">
          {note.extracted.map((e) => (
            <div
              key={e.text}
              className="p-3 rounded-md bg-light-background border border-light-outline flex flex-col gap-1"
            >
              <div className="flex items-center justify-between">
                <Badge tone={e.tone}>{e.category}</Badge>
                <span className={`text-label-sm ${e.stateTone}`}>{e.state}</span>
              </div>
              <p className="text-body-md text-light-on-surface">{e.text}</p>
            </div>
          ))}
        </div>
      </aside>
    </main>
  );
}

/** Human review of AI-extracted facts (Stitch screen 15). */
export function NoteReview({ note }) {
  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
      <section className={`lg:col-span-5 ${SECTION} p-gutter-lg self-start`}>
        <h2 className="font-title text-title-md text-light-on-surface mb-gutter-sm">Source visit note</h2>
        <p className="text-body-md text-light-on-surface leading-relaxed">
          <Marked segments={note.sourceText} className="px-1 rounded" />
        </p>
      </section>

      <section className="lg:col-span-7 flex flex-col gap-gutter-md">
        {note.review.map((r) => {
          const conflict = Boolean(r.conflict);
          return (
            <article
              key={r.value}
              className={`bg-light-surface rounded-lg p-gutter-md shadow-sm flex flex-col gap-gutter-sm ${
                conflict ? "border-2 border-warning" : "border border-light-outline"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <Badge tone={r.tone}>{r.category}</Badge>
                <span className={`text-label-sm ${r.confidenceTone}`}>{r.confidence}</span>
              </div>

              {conflict ? (
                <div className="p-2.5 rounded bg-warning-container text-on-warning-container text-body-md flex flex-col gap-2">
                  <div className="flex items-center gap-1.5 font-medium">
                    <Icon name="alert-circle" className="w-4 h-4" />
                    <span>Conflict detected with existing memory</span>
                  </div>
                  <p className="text-caption">
                    Existing memory says: &ldquo;{r.conflict.existing}&rdquo;. This note says: &ldquo;
                    {r.conflict.incoming}&rdquo;.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className="px-2.5 py-1 rounded bg-light-surface text-light-on-surface text-label-sm">
                      Keep existing
                    </button>
                    <button type="button" className="px-2.5 py-1 rounded bg-primary text-on-primary text-label-sm">
                      Replace with new
                    </button>
                    <button type="button" className="px-2.5 py-1 rounded bg-light-surface text-light-on-surface text-label-sm">
                      Keep both
                    </button>
                  </div>
                </div>
              ) : null}

              <TextInput type="text" defaultValue={r.value} className="min-h-10! py-1.5!" />

              {conflict ? null : r.meta ? (
                <div className="flex items-center justify-between gap-2 text-caption text-light-on-surface-subtle">
                  <span>{r.meta}</span>
                  <button type="button" className="px-3 py-1.5 rounded bg-primary text-on-primary text-label-sm">
                    Approve
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-end gap-2">
                  <button type="button" className="px-3 py-1.5 rounded border border-light-outline text-label-sm text-danger">
                    Reject
                  </button>
                  <button
                    type="button"
                    className={`px-3 py-1.5 rounded text-label-sm ${
                      r.approved ? "bg-success text-on-success" : "bg-primary text-on-primary"
                    }`}
                  >
                    {r.approved ? "Approved" : "Approve"}
                  </button>
                </div>
              )}
            </article>
          );
        })}
        <div className="flex items-center justify-end pt-gutter-sm">
          <Button variant="primary-lg" className="px-6! py-3!">
            Save to patient memory ({note.review.length} approved)
          </Button>
        </div>
      </section>
    </main>
  );
}
