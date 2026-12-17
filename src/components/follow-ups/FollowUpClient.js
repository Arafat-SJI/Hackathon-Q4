"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import FormAlert from "@/components/auth/FormAlert";
import Button from "@/components/ui/Button";
import { Field, Select, TextInput } from "@/components/ui/Field";
import { requestJson } from "@/lib/client/api";

const SELECT_CLASS =
  "w-full min-h-10 px-3 py-1.5 rounded border border-light-outline-strong bg-light-surface text-body-md";

const PRIORITY_OPTIONS = [
  { value: "high", label: "High" },
  { value: "normal", label: "Normal" },
  { value: "low", label: "Low" },
];

/** Clinic follow-up filters (status, owner, due range) kept in the URL. */
export function FollowUpFilters({ status, owner, range, staff }) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();

  function set(key, value) {
    const next = new URLSearchParams(search.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const filters = [
    {
      key: "status",
      label: "Status",
      value: status,
      options: [
        { value: "", label: "Open" },
        { value: "overdue", label: "Overdue" },
        { value: "soon", label: "Due in 7 days" },
        { value: "completed", label: "Completed" },
        { value: "all", label: "All statuses" },
      ],
    },
    {
      key: "owner",
      label: "Owner",
      value: owner,
      options: [{ value: "", label: "All staff" }, { value: "me", label: "Assigned to me" }, ...staff],
    },
    {
      key: "range",
      label: "Due",
      value: range,
      options: [
        { value: "", label: "Any date" },
        { value: "today", label: "Today" },
        { value: "week", label: "This week" },
        { value: "overdue", label: "Past due" },
      ],
    },
  ];

  return (
    <section
      aria-label="Follow-up filters"
      className="bg-light-surface border border-light-outline rounded-lg p-gutter-md shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm"
    >
      {filters.map((f) => (
        <label key={f.key} className="flex flex-col gap-1">
          <span className="text-label-sm text-light-on-surface-subtle">{f.label}</span>
          <select value={f.value} onChange={(e) => set(f.key, e.target.value)} className={SELECT_CLASS}>
            {f.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      ))}
    </section>
  );
}

/** "Mark done" (or "Reopen" for completed items). Plain text button unless `variant` is set. */
export function MarkDoneButton({ id, completed = false, variant, className }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function onClick() {
    setPending(true);
    setError("");
    const result = await requestJson(`/api/follow-ups/${id}`, {
      method: "PATCH",
      body: { action: completed ? "reopen" : "complete" },
    });
    setPending(false);
    if (!result.ok) setError(result.error.message);
    router.refresh();
  }

  const label = pending ? "Saving…" : completed ? "Reopen" : "Mark done";
  return (
    <span className="inline-flex flex-col items-end gap-0.5">
      {variant ? (
        <Button variant={variant} disabled={pending} onClick={onClick}>
          {label}
        </Button>
      ) : (
        <button type="button" disabled={pending} onClick={onClick} className={className}>
          {label}
        </button>
      )}
      {error ? (
        <span role="alert" className="text-caption text-danger">
          {error}
        </span>
      ) : null}
    </span>
  );
}

/** Add (no `item`) or edit / reassign (`item`) a follow-up. */
export function FollowUpForm({ patientId, item, staff, cancelHref }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState({});

  async function onSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body = {
      description: form.get("description"),
      due_date: form.get("due_date"),
      priority: form.get("priority"),
      owner_id: form.get("owner_id"),
      ...(item ? { action: "update", reason: form.get("reason") } : {}),
    };
    setPending(true);
    setError("");
    const result = item
      ? await requestJson(`/api/follow-ups/${item.id}`, { method: "PATCH", body })
      : await requestJson(`/api/patients/${patientId}/follow-ups`, { method: "POST", body });
    setPending(false);
    if (!result.ok) {
      setFields(result.error.fields ?? {});
      setError(result.error.message);
      return;
    }
    router.replace(cancelHref, { scroll: false });
    router.refresh();
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="bg-light-surface border border-primary/40 rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-sm"
    >
      <h2 className="font-title text-title-md text-light-on-surface">{item ? "Edit or reassign follow-up" : "Add follow-up"}</h2>
      <FormAlert>{error}</FormAlert>
      <Field label="Follow-up" error={fields.description}>
        <TextInput name="description" maxLength={300} defaultValue={item?.description ?? ""} placeholder="e.g. Review blood pressure" />
      </Field>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
        <Field label="Due date" error={fields.due_date}>
          <TextInput type="date" name="due_date" defaultValue={item?.dueDate ?? ""} />
        </Field>
        <Field label="Priority" error={fields.priority}>
          <Select name="priority" options={PRIORITY_OPTIONS} defaultValue={item?.priorityKey ?? "normal"} />
        </Field>
        <Field label="Owner" error={fields.owner_id}>
          <Select name="owner_id" options={[{ value: "", label: "Unassigned" }, ...staff]} defaultValue={item?.ownerId ?? ""} />
        </Field>
      </div>
      {item ? (
        <Field label="Reason (optional)" error={fields.reason}>
          <TextInput name="reason" maxLength={300} placeholder="e.g. Sadia is on leave this week" />
        </Field>
      ) : null}
      <div className="flex items-center justify-end gap-gutter-sm">
        <Button variant="outline-sm" href={cancelHref}>
          Cancel
        </Button>
        <Button variant="primary-sm" type="submit" icon={pending ? "loader-2" : undefined} disabled={pending}>
          {pending ? "Saving…" : item ? "Save follow-up" : "Add follow-up"}
        </Button>
      </div>
    </form>
  );
}
