"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import FormAlert from "@/components/auth/FormAlert";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Field, Select, TextInput, Textarea, inputClass } from "@/components/ui/Field";
import Icon from "@/components/ui/Icon";
import Marked from "@/components/ui/Marked";
import { requestJson } from "@/lib/client/api";

const SECTION = "bg-light-surface border border-light-outline rounded-lg shadow-sm";
const EXTRACT_CHAR_LIMIT = 6000;

const NOTE_TYPE_OPTIONS = [
  { value: "consultation", label: "Consultation" },
  { value: "follow_up", label: "Follow-up" },
  { value: "handoff", label: "Handoff" },
  { value: "phone", label: "Phone / Chat" },
];

/**
 * Explicit "Extract memory" / "Re-run extraction" action. The only way (besides the
 * note form's extract button) that a model call can happen.
 */
export function ExtractButton({ patientId, noteId, className, variant, icon, children }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  async function onClick() {
    setPending(true);
    setMessage("");
    const result = await requestJson(`/api/notes/${noteId}/extract`, { method: "POST" });
    setPending(false);
    if (!result.ok) {
      setMessage(result.error.message);
      router.refresh();
      return;
    }
    if (result.data.note.status === "pending_review") {
      router.push(`/patients/${patientId}/notes/${noteId}/review`);
    } else if (result.data.reused) {
      setMessage("Already extracted. The note text has not changed.");
    }
    router.refresh();
  }

  const label = pending ? "Extracting…" : children;
  return (
    <span className="inline-flex flex-col items-end gap-1">
      {variant ? (
        <Button variant={variant} icon={pending ? "loader-2" : icon} disabled={pending} onClick={onClick}>
          {label}
        </Button>
      ) : (
        <button type="button" disabled={pending} onClick={onClick} className={className}>
          {label}
        </button>
      )}
      {message ? (
        <span role="status" className="text-caption text-light-on-surface-subtle">
          {message}
        </span>
      ) : null}
    </span>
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

/**
 * Add / edit visit note form and extraction explainer (Stitch screen 13).
 * `note` (optional) = { id, title, visitLocal, noteType, rawText } when editing.
 */
export function NoteForm({ patientId, note, defaultVisitLocal }) {
  const router = useRouter();
  const [noteId, setNoteId] = useState(note?.id ?? null);
  const [chars, setChars] = useState(note?.rawText?.length ?? 0);
  const [pending, setPending] = useState(null);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const typeOptions =
    note && !NOTE_TYPE_OPTIONS.some((o) => o.value === note.noteType)
      ? [...NOTE_TYPE_OPTIONS, { value: "other", label: "Other" }]
      : NOTE_TYPE_OPTIONS;

  async function onSubmit(event) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    const extract = event.nativeEvent.submitter?.value === "extract";
    const body = {
      title: String(form.get("title") ?? "").trim(),
      visit_at: String(form.get("visit_at") ?? ""),
      note_type: String(form.get("note_type") ?? "consultation"),
      raw_text: String(form.get("raw_text") ?? "").trim(),
    };
    if (body.raw_text.length < 10) {
      setFieldErrors({ raw_text: "Write the visit note (at least 10 characters)." });
      setError("Please fix the highlighted fields.");
      return;
    }

    setError("");
    setFieldErrors({});
    setPending(extract ? "extract" : "save");

    let id = noteId;
    if (id) {
      const saved = await requestJson(`/api/notes/${id}`, { method: "PATCH", body });
      if (!saved.ok) {
        setPending(null);
        setFieldErrors(saved.error.fields ?? {});
        setError(saved.error.message);
        return;
      }
    } else {
      const created = await requestJson(`/api/patients/${patientId}/notes`, { method: "POST", body: { ...body, extract } });
      if (!created.ok) {
        setPending(null);
        setFieldErrors(created.error.fields ?? {});
        setError(created.error.message);
        return;
      }
      id = created.data.note.id;
      setNoteId(id);
      if (extract) {
        if (created.data.error) {
          setPending(null);
          setError(`The note was saved as a draft, but extraction failed: ${created.data.error.message}`);
          router.refresh();
          return;
        }
        router.push(`/patients/${patientId}/notes/${id}/review`);
        router.refresh();
        return;
      }
    }

    if (extract) {
      const extracted = await requestJson(`/api/notes/${id}/extract`, { method: "POST" });
      if (!extracted.ok) {
        setPending(null);
        setError(`The note was saved, but extraction failed: ${extracted.error.message}`);
        router.refresh();
        return;
      }
      router.push(
        extracted.data.note.status === "pending_review"
          ? `/patients/${patientId}/notes/${id}/review`
          : `/patients/${patientId}/notes/${id}`,
      );
    } else {
      router.push(`/patients/${patientId}/notes/${id}`);
    }
    router.refresh();
  }

  const clearField = (event) => {
    const name = event.target?.name;
    if (name === "raw_text") setChars(event.target.value.length);
    if (name && fieldErrors[name]) setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
      <form
        onSubmit={onSubmit}
        onChange={clearField}
        noValidate
        className={`lg:col-span-7 ${SECTION} p-gutter-lg flex flex-col gap-gutter-md`}
      >
        <FormAlert>{error}</FormAlert>
        <Field label="Note title" error={fieldErrors.title}>
          <TextInput
            type="text"
            name="title"
            maxLength={200}
            defaultValue={note?.title ?? ""}
            placeholder="e.g. Respiratory Follow-up & Antibiotic Review"
          />
        </Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <Field label="Visit date & time" error={fieldErrors.visit_at}>
            <TextInput type="datetime-local" name="visit_at" defaultValue={note?.visitLocal ?? defaultVisitLocal} />
          </Field>
          <Field label="Note type" error={fieldErrors.note_type}>
            <Select name="note_type" options={typeOptions} defaultValue={note?.noteType ?? "consultation"} />
          </Field>
        </div>
        <label className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="text-label-md text-light-on-surface">Visit note</span>
            <span className="text-caption text-light-on-surface-subtle">{chars.toLocaleString("en-US")} characters</span>
          </div>
          <Textarea
            rows={8}
            name="raw_text"
            maxLength={20000}
            className={inputClass}
            defaultValue={note?.rawText ?? ""}
            placeholder="Patient reports Penicillin allergy causing rash in 2024. Switched antibiotic from Amoxicillin to Azithromycin 500mg daily for 5 days…"
          />
          {fieldErrors.raw_text ? (
            <span role="alert" className="text-caption text-danger">
              {fieldErrors.raw_text}
            </span>
          ) : (
            <span className="text-caption text-light-on-surface-subtle">
              {chars > EXTRACT_CHAR_LIMIT
                ? `Only the first ${EXTRACT_CHAR_LIMIT.toLocaleString("en-US")} characters are read during extraction.`
                : "Write naturally. The AI will extract allergies, medications, decisions, reasons, follow-ups, and owners."}
            </span>
          )}
        </label>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-light-outline">
          <Button variant="outline-md" type="submit" value="save" disabled={Boolean(pending)}>
            {pending === "save" ? "Saving…" : "Save draft"}
          </Button>
          <Button
            variant="primary-lg"
            icon={pending === "extract" ? "loader-2" : "sparkles"}
            type="submit"
            value="extract"
            disabled={Boolean(pending)}
          >
            {pending === "extract" ? "Extracting…" : "Save and extract memory"}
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
        <div
          role="status"
          className="p-gutter-md rounded-md bg-ai-surface border border-ai-border flex items-center gap-3 text-on-ai-surface"
        >
          <Icon
            name="loader-2"
            className={`w-5 h-5 text-accent shrink-0 ${pending === "extract" ? "animate-spin" : ""}`}
          />
          <span className="text-body-md">
            {pending === "extract"
              ? "Reading note & extracting structured memory…"
              : "Ready to read note & extract structured memory. Nothing is sent to the AI until you click Save and extract."}
          </span>
        </div>
      </aside>
    </main>
  );
}

const CONFLICT_CHOICES = [
  ["keep_existing", "Keep existing"],
  ["replace", "Replace with new"],
  ["keep_both", "Keep both"],
];
const HIGH_CONFIDENCE = 0.9;

function initialDecisions(review) {
  const map = {};
  for (const r of review.review) {
    const saved = r.decision;
    map[r.index] = {
      action: saved ? saved.action : null,
      text: saved?.fact_text ?? r.value,
      resolution: saved?.resolution ?? null,
    };
  }
  return map;
}

/** Human review of AI-extracted facts (Stitch screen 15). Posts decisions to /api/notes/[id]/review. */
export function NoteReview({ patientId, note }) {
  const router = useRouter();
  const [decisions, setDecisions] = useState(() => initialDecisions(note));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const readOnly = note.readOnly;

  const update = (index, patch) => {
    setDecisions((prev) => ({ ...prev, [index]: { ...prev[index], ...patch } }));
    setFieldErrors((prev) => (prev[`fact_${index}`] ? { ...prev, [`fact_${index}`]: undefined } : prev));
  };
  const isApproved = (r) => {
    const d = decisions[r.index];
    if (r.conflict) return Boolean(d.resolution) && d.resolution !== "keep_existing";
    return d.action === "approve" || d.action === "edit";
  };
  const approvedCount = note.review.filter(isApproved).length;

  async function onSubmit(event) {
    event.preventDefault();
    if (readOnly || pending) return;
    if (event.nativeEvent.submitter?.value === "approve-high") {
      setDecisions((prev) => {
        const next = { ...prev };
        for (const r of note.review) {
          if (!r.conflict && r.confidenceValue >= HIGH_CONFIDENCE && !next[r.index].action) {
            next[r.index] = { ...next[r.index], action: "approve" };
          }
        }
        return next;
      });
      return;
    }

    const unresolved = note.review.filter((r) => r.conflict && !decisions[r.index].resolution);
    if (unresolved.length) {
      setError(`Resolve ${unresolved.length === 1 ? "the conflict" : `all ${unresolved.length} conflicts`} before saving.`);
      setFieldErrors(Object.fromEntries(unresolved.map((r) => [`fact_${r.index}`, "Choose how to resolve this conflict."])));
      return;
    }

    const body = {
      decisions: note.review.map((r) => {
        const d = decisions[r.index];
        const text = d.text.trim();
        const approved = r.conflict ? true : d.action === "approve" || d.action === "edit";
        if (!approved) return { index: r.index, action: "reject" };
        return {
          index: r.index,
          action: text !== r.value ? "edit" : "approve",
          fact_text: text,
          resolution: r.conflict ? d.resolution : undefined,
        };
      }),
    };

    setError("");
    setPending(true);
    const result = await requestJson(`/api/notes/${note.id}/review`, { method: "POST", body });
    if (!result.ok) {
      setPending(false);
      setFieldErrors(result.error.fields ?? {});
      setError(result.error.message);
      return;
    }
    router.push(`/patients/${patientId}/notes/${note.id}`);
    router.refresh();
  }

  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
      <section className={`lg:col-span-5 ${SECTION} p-gutter-lg self-start`}>
        <h2 className="font-title text-title-md text-light-on-surface mb-gutter-sm">Source visit note</h2>
        <p className="text-body-md text-light-on-surface leading-relaxed whitespace-pre-line">
          <Marked segments={note.sourceText} className="px-1 rounded" />
        </p>
      </section>

      <form id="note-review-form" onSubmit={onSubmit} noValidate className="lg:col-span-7 flex flex-col gap-gutter-md">
        <FormAlert>{error}</FormAlert>
        {readOnly ? (
          <FormAlert tone="success" icon="check-circle-2">
            {note.status === "approved"
              ? "This review was saved. Approved facts are now active patient memory."
              : "This review was saved. No facts were added to patient memory."}
          </FormAlert>
        ) : null}
        {note.review.map((r) => {
          const conflict = Boolean(r.conflict);
          const d = decisions[r.index];
          const approved = isApproved(r);
          const rejected = !conflict && d.action === "reject";
          const fieldError = fieldErrors[`fact_${r.index}`];
          return (
            <article
              key={r.index}
              className={`bg-light-surface rounded-lg p-gutter-md shadow-sm flex flex-col gap-gutter-sm ${
                conflict ? "border-2 border-warning" : "border border-light-outline"
              } ${rejected ? "opacity-60" : ""}`}
            >
              <div className="flex items-center justify-between gap-2">
                <Badge tone={r.tone}>{r.category}</Badge>
                <span className={`text-label-sm ${r.confidenceTone}`}>{r.confidence}</span>
              </div>

              {conflict ? (
                <div className="p-2.5 rounded bg-warning-container text-on-warning-container text-body-md flex flex-col gap-2">
                  <div className="flex items-center gap-1.5 font-medium">
                    <Icon name="alert-circle" className="w-4 h-4" />
                    <span>Conflict detected with existing memory{r.conflict.cite ? ` [${r.conflict.cite}]` : ""}</span>
                  </div>
                  <p className="text-caption">
                    Existing memory says: &ldquo;{r.conflict.existing}&rdquo;. This note says: &ldquo;
                    {r.conflict.incoming}&rdquo;.
                  </p>
                  <div className="flex flex-wrap gap-2" role="group" aria-label="Resolve conflict">
                    {CONFLICT_CHOICES.map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        disabled={readOnly}
                        aria-pressed={d.resolution === value}
                        onClick={() => update(r.index, { resolution: value })}
                        className={`px-2.5 py-1 rounded text-label-sm ${
                          d.resolution === value ? "bg-primary text-on-primary" : "bg-light-surface text-light-on-surface"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              <TextInput
                type="text"
                aria-label={`${r.category} fact`}
                value={d.text}
                readOnly={readOnly}
                maxLength={300}
                onChange={(e) => update(r.index, { text: e.target.value })}
                className="min-h-10! py-1.5!"
              />
              {!r.quoteVerified ? (
                <span className="text-caption text-warning">Source quote not found in the note. Check this fact carefully.</span>
              ) : null}
              {fieldError ? (
                <span role="alert" className="text-caption text-danger">
                  {fieldError}
                </span>
              ) : null}

              {conflict ? null : r.meta ? (
                <div className="flex items-center justify-between gap-2 text-caption text-light-on-surface-subtle">
                  <span>{r.meta}</span>
                  <button
                    type="button"
                    disabled={readOnly}
                    aria-pressed={approved}
                    onClick={() => update(r.index, { action: approved ? "reject" : "approve" })}
                    className={`px-3 py-1.5 rounded text-label-sm ${
                      approved ? "bg-success text-on-success" : "bg-primary text-on-primary"
                    }`}
                  >
                    {approved ? "Approved" : "Approve"}
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={readOnly}
                    aria-pressed={rejected}
                    onClick={() => update(r.index, { action: "reject" })}
                    className="px-3 py-1.5 rounded border border-light-outline text-label-sm text-danger"
                  >
                    {rejected ? "Rejected" : "Reject"}
                  </button>
                  <button
                    type="button"
                    disabled={readOnly}
                    aria-pressed={approved}
                    onClick={() => update(r.index, { action: "approve" })}
                    className={`px-3 py-1.5 rounded text-label-sm ${
                      approved ? "bg-success text-on-success" : "bg-primary text-on-primary"
                    }`}
                  >
                    {approved ? "Approved" : "Approve"}
                  </button>
                </div>
              )}
            </article>
          );
        })}
        <div className="flex items-center justify-end pt-gutter-sm">
          {readOnly ? (
            <Button variant="primary-lg" href={`/patients/${patientId}/notes/${note.id}`} className="px-6! py-3!">
              View note
            </Button>
          ) : (
            <Button variant="primary-lg" type="submit" value="save" disabled={pending} className="px-6! py-3!">
              {pending ? "Saving…" : `Save to patient memory (${approvedCount} approved)`}
            </Button>
          )}
        </div>
      </form>
    </main>
  );
}
