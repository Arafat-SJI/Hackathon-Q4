"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import FormAlert from "@/components/auth/FormAlert";
import Button from "@/components/ui/Button";
import { Field, Select, TextInput, Textarea } from "@/components/ui/Field";
import Icon from "@/components/ui/Icon";
import { requestJson } from "@/lib/client/api";

const SECTION = "bg-light-surface border border-light-outline rounded-lg shadow-sm";

export const CATEGORY_OPTIONS = [
  { value: "allergy", label: "Allergy" },
  { value: "medication", label: "Medication" },
  { value: "decision", label: "Decision" },
  { value: "reason", label: "Reason" },
  { value: "follow_up", label: "Follow-up" },
  { value: "owner", label: "Owner" },
  { value: "preference", label: "Preference" },
  { value: "context", label: "Context" },
  { value: "other", label: "Other" },
];

/** Text filter + "Show forgotten items" (Stitch filter row); state lives in the URL (?q=&status=all). */
export function MemoryFilters({ q = "", showForgotten = false }) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  function push(changes) {
    const next = new URLSearchParams(search.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    next.delete("item");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-sm">
      <div className="flex-1 relative">
        <Icon
          name="search"
          className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-light-on-surface-subtle"
        />
        <input
          type="search"
          aria-label="Search memory"
          placeholder="Filter memory items…"
          defaultValue={q}
          maxLength={80}
          onChange={(e) => {
            const value = e.target.value.trim();
            clearTimeout(timer.current);
            timer.current = setTimeout(() => push({ q: value }), 300);
          }}
          className="w-full min-h-11 pl-9 pr-3 py-2 rounded border border-light-outline-strong bg-light-surface text-body-md focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
        />
      </div>
      <label className="inline-flex items-center gap-2 px-3 py-2 rounded border border-light-outline bg-light-surface text-label-md text-light-on-surface cursor-pointer">
        <input
          type="checkbox"
          defaultChecked={showForgotten}
          onChange={(e) => push({ status: e.target.checked ? "all" : "" })}
          className="rounded text-primary focus:ring-primary"
        />
        <span>Show forgotten items</span>
      </label>
    </div>
  );
}

/** One-click verify on a memory card. */
export function VerifyButton({ memoryId, className, children = "Verify" }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function onClick() {
    setPending(true);
    setError("");
    const result = await requestJson(`/api/memory/${memoryId}/verify`, { method: "POST" });
    setPending(false);
    if (!result.ok) setError(result.error.message);
    router.refresh();
  }

  return (
    <>
      <button type="button" disabled={pending} onClick={onClick} className={className}>
        {pending ? "Verifying…" : children}
      </button>
      {error ? (
        <span role="alert" className="text-danger">
          {error}
        </span>
      ) : null}
    </>
  );
}

/** Manual add form, opened from the top bar ("Add memory manually" → ?add=1). */
export function AddMemoryForm({ patientId }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState({});

  async function onSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    const result = await requestJson(`/api/patients/${patientId}/memory`, {
      method: "POST",
      body: {
        category: form.get("category"),
        title: form.get("title"),
        fact_text: form.get("fact_text"),
        reason: form.get("reason"),
      },
    });
    setPending(false);
    if (!result.ok) {
      setFields(result.error.fields ?? {});
      setError(result.error.message);
      return;
    }
    router.replace(pathname, { scroll: false });
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className={`${SECTION} p-gutter-md flex flex-col gap-gutter-sm`} noValidate>
      <div className="flex items-center justify-between">
        <h2 className="font-title text-title-md text-light-on-surface">Add memory manually</h2>
        <span className="text-caption text-light-on-surface-subtle">Saved as active, unverified</span>
      </div>
      <FormAlert>{error}</FormAlert>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
        <Field label="Category" error={fields.category}>
          <Select name="category" options={CATEGORY_OPTIONS} defaultValue="context" />
        </Field>
        <Field label="Short title (optional)" error={fields.title} className="sm:col-span-2">
          <TextInput name="title" maxLength={120} placeholder="e.g. Penicillin allergy" />
        </Field>
      </div>
      <Field label="Fact" error={fields.fact_text}>
        <Textarea name="fact_text" rows={2} maxLength={300} required placeholder="One short, specific fact" />
      </Field>
      <Field label="Source / reason (optional)" error={fields.reason}>
        <TextInput name="reason" maxLength={300} placeholder="e.g. Confirmed by phone with patient" />
      </Field>
      <div className="flex items-center justify-end gap-gutter-sm">
        <Button variant="outline-sm" href={pathname}>
          Cancel
        </Button>
        <Button variant="primary-sm" type="submit" icon={pending ? "loader-2" : "plus"} disabled={pending}>
          {pending ? "Saving…" : "Add memory"}
        </Button>
      </div>
    </form>
  );
}

const MODE_COPY = {
  edit: { title: "Edit memory item", submit: "Save change", icon: "check-circle-2", variant: "primary-sm" },
  forget: { title: "Forget this item", submit: "Forget item", icon: "eye-off", variant: "danger-sm" },
  restore: { title: "Restore this item", submit: "Restore item", icon: "history", variant: "primary-sm" },
  verify: { title: "Verify this item", submit: "Mark as verified", icon: "shield-check", variant: "primary-sm" },
};

/**
 * Edit (with reason) / forget (reason required) / restore / verify panel on the memory
 * detail page. Opened from the top-bar actions (?mode=edit|forget|restore|verify).
 */
export function MemoryActionPanel({ item, mode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState({});
  const copy = MODE_COPY[mode];
  if (!copy) return null;

  async function onSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    const reason = String(form.get("reason") ?? "");
    const result =
      mode === "edit"
        ? await requestJson(`/api/memory/${item.id}`, {
            method: "PATCH",
            body: { fact_text: form.get("fact_text"), title: form.get("title"), category: form.get("category"), reason },
          })
        : await requestJson(`/api/memory/${item.id}/${mode}`, { method: "POST", body: mode === "verify" ? {} : { reason } });
    setPending(false);
    if (!result.ok) {
      setFields(result.error.fields ?? {});
      setError(result.error.message);
      return;
    }
    router.replace(pathname, { scroll: false });
    router.refresh();
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className={`${SECTION} p-gutter-lg flex flex-col gap-gutter-sm ${mode === "forget" ? "border-danger/40" : ""}`}
    >
      <h2 className="font-title text-title-md text-light-on-surface">{copy.title}</h2>
      <FormAlert>{error}</FormAlert>
      {mode === "edit" ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
            <Field label="Category" error={fields.category}>
              <Select name="category" options={CATEGORY_OPTIONS} defaultValue={item.categoryKey} />
            </Field>
            <Field label="Title" error={fields.title} className="sm:col-span-2">
              <TextInput name="title" maxLength={120} defaultValue={item.rawTitle} />
            </Field>
          </div>
          <Field label="Fact" error={fields.fact_text}>
            <Textarea name="fact_text" rows={2} maxLength={300} defaultValue={item.text} />
          </Field>
        </>
      ) : null}
      {mode === "forget" ? (
        <p className="text-body-md text-light-on-surface-subtle">
          Forgotten items stay in the audit history but are never used by the copilot. You can restore it later.
        </p>
      ) : null}
      {mode !== "verify" ? (
        <Field
          label={mode === "restore" ? "Reason (optional)" : "Reason (required)"}
          error={fields.reason}
        >
          <TextInput
            name="reason"
            maxLength={300}
            required={mode !== "restore"}
            placeholder={mode === "forget" ? "e.g. Entered on the wrong patient" : "e.g. Corrected dose after pharmacy call"}
          />
        </Field>
      ) : null}
      <div className="flex items-center justify-end gap-gutter-sm">
        <Button variant="outline-sm" href={pathname}>
          Cancel
        </Button>
        <Button variant={copy.variant} type="submit" icon={pending ? "loader-2" : copy.icon} disabled={pending}>
          {pending ? "Saving…" : copy.submit}
        </Button>
      </div>
    </form>
  );
}
