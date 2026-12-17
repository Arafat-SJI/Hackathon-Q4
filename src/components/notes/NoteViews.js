import Link from "next/link";
import FormAlert from "@/components/auth/FormAlert";
import { ExtractButton } from "@/components/notes/NoteClient";
import Badge from "@/components/ui/Badge";
import Marked from "@/components/ui/Marked";

export { NoteForm, NoteReview } from "@/components/notes/NoteClient";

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
                  {n.canExtract ? (
                    <ExtractButton
                      patientId={patientId}
                      noteId={n.id}
                      className="text-light-on-surface-subtle hover:text-light-on-surface disabled:opacity-60"
                    >
                      {n.extractionStatus === "draft" ? "Extract memory" : "Re-run extraction"}
                    </ExtractButton>
                  ) : null}
                </div>
              </div>
            )}
          </article>
        );
      })}
    </main>
  );
}

const EMPTY_EXTRACTED = {
  draft: "Not extracted yet. Click Extract memory to read this note. Facts are only saved after your review.",
  extracting: "Extraction is running…",
  failed: "Extraction failed. You can try again.",
  rejected: "The review saved no facts from this note.",
  approved: "The review saved no facts from this note.",
};

/** Highlighted note and extracted memory (Stitch screen 14). */
export function NoteDetail({ patientId, note }) {
  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
      <section className={`lg:col-span-7 ${SECTION} p-gutter-lg flex flex-col gap-gutter-md`}>
        <div className="flex items-center justify-between">
          <h2 className="font-title text-title-md text-light-on-surface">Original visit note</h2>
          <Badge tone={note.statusTone}>{note.detailStatus}</Badge>
        </div>
        <p className="text-body-lg text-light-on-surface leading-relaxed whitespace-pre-line">
          <Marked segments={note.segments} />
        </p>
      </section>
      <aside className={`lg:col-span-5 ${SECTION} p-gutter-lg flex flex-col gap-gutter-md`}>
        <h2 className="font-title text-title-md text-light-on-surface">
          Extracted memory from this note ({note.extractedCount})
        </h2>
        <FormAlert>{note.extractionError}</FormAlert>
        <div className="flex flex-col gap-gutter-sm">
          {note.extracted.map((e) => (
            <div
              key={e.key}
              className="p-3 rounded-md bg-light-background border border-light-outline flex flex-col gap-1"
            >
              <div className="flex items-center justify-between">
                <Badge tone={e.tone}>{e.category}</Badge>
                <span className={`text-label-sm ${e.stateTone}`}>{e.state}</span>
              </div>
              <p className="text-body-md text-light-on-surface">{e.text}</p>
            </div>
          ))}
          {note.extracted.length ? null : (
            <p className="text-body-md text-light-on-surface-subtle">{EMPTY_EXTRACTED[note.extractionStatus]}</p>
          )}
        </div>
        {note.canExtract ? (
          <div className="flex justify-end">
            <ExtractButton patientId={patientId} noteId={note.id} variant="primary-sm" icon="sparkles">
              {note.extractionStatus === "draft" ? "Extract memory" : "Re-extract"}
            </ExtractButton>
          </div>
        ) : null}
        {note.usage ? (
          <p className="text-caption text-light-on-surface-subtle">
            Extracted with {note.usage.model} · {note.usage.promptTokens ?? "?"} input / {note.usage.completionTokens ?? "?"}{" "}
            output tokens
          </p>
        ) : null}
      </aside>
    </main>
  );
}
