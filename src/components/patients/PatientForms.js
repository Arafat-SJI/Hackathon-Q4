"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import FormAlert from "@/components/auth/FormAlert";
import Button from "@/components/ui/Button";
import { Field, Select, TextInput, Textarea } from "@/components/ui/Field";
import { requestJson } from "@/lib/client/api";

function FormSection({ title, children }) {
  return (
    <section className="flex flex-col gap-gutter-md">
      <h2 className="font-title text-title-lg text-light-on-surface border-b border-light-outline pb-2">{title}</h2>
      {children}
    </section>
  );
}

// Clears a field's validation message as soon as the user edits that field.
const clearFieldError = (setFieldErrors) => (event) => {
  const name = event.target?.name;
  if (name) setFieldErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
};

const read = (form, key) => String(form.get(key) ?? "").trim();

/** Client-side checks that mirror the API rules, so most mistakes never leave the browser. */
function checkBasics({ full_name, dob }) {
  const fields = {};
  if (full_name.length < 2) fields.full_name = "Enter the patient's full name (at least 2 characters).";
  if (dob && dob > new Date().toISOString().slice(0, 10)) fields.dob = "Date of birth cannot be in the future.";
  return fields;
}

/** Add patient form (Stitch screen 09). Posts to /api/patients. */
export function NewPatientForm({ nextCode, owners, defaultOwnerId }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  async function onSubmit(event) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const intent = event.nativeEvent.submitter?.value ?? "save";

    const body = {
      full_name: read(form, "full_name"),
      dob: read(form, "dob"),
      sex: read(form, "sex"),
      phone: read(form, "phone"),
      email: read(form, "email"),
      emergency_contact_name: read(form, "emergency_contact_name"),
      emergency_contact_relation: read(form, "emergency_contact_relation"),
      emergency_contact_phone: read(form, "emergency_contact_phone"),
      allergies: read(form, "allergies"),
      medications: read(form, "medications"),
      primary_doctor_id: read(form, "primary_doctor_id"),
      notes: read(form, "notes"),
    };

    const local = checkBasics(body);
    if (Object.keys(local).length) {
      setFieldErrors(local);
      setError("Please fix the highlighted fields.");
      return;
    }

    setFieldErrors({});
    setPending(true);
    const result = await requestJson("/api/patients", { method: "POST", body });
    if (!result.ok) {
      setPending(false);
      setFieldErrors(result.error.fields);
      setError(result.error.message);
      return;
    }

    const id = result.data.patient.id;
    router.push(intent === "note" ? `/patients/${id}/notes/new` : `/patients/${id}`);
    router.refresh();
  }

  return (
    <form
      onSubmit={onSubmit}
      onChange={clearFieldError(setFieldErrors)}
      noValidate
      className="bg-light-surface border border-light-outline rounded-lg p-gutter-lg lg:p-gutter-xl shadow-sm flex flex-col gap-gutter-lg"
    >
      <FormAlert>{error}</FormAlert>
      <FormSection title="Basic information">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <Field label="Full name" className="sm:col-span-2" error={fieldErrors.full_name}>
            <TextInput name="full_name" type="text" placeholder="e.g. Tariqul Islam" required />
          </Field>
          <Field label="Date of birth" error={fieldErrors.dob}>
            <TextInput name="dob" type="date" />
          </Field>
          <Field label="Sex" error={fieldErrors.sex}>
            <Select name="sex" options={["Female", "Male", "Other"]} />
          </Field>
          <Field label="Phone" error={fieldErrors.phone}>
            <TextInput name="phone" type="tel" placeholder="+880 1711-000000" />
          </Field>
          <Field label="Email (optional)" error={fieldErrors.email}>
            <TextInput name="email" type="email" placeholder="patient@example.com" />
          </Field>
          <Field label="Patient ID" className="sm:col-span-2" hint="Assigned automatically when you save.">
            <TextInput type="text" value={nextCode} readOnly mono />
          </Field>
        </div>
      </FormSection>

      <FormSection title="Emergency contact">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
          <Field label="Contact name" error={fieldErrors.emergency_contact_name}>
            <TextInput name="emergency_contact_name" type="text" placeholder="e.g. Tariq Rahman" />
          </Field>
          <Field label="Relation" error={fieldErrors.emergency_contact_relation}>
            <TextInput name="emergency_contact_relation" type="text" placeholder="e.g. Spouse" />
          </Field>
          <Field label="Emergency phone" error={fieldErrors.emergency_contact_phone}>
            <TextInput name="emergency_contact_phone" type="tel" placeholder="+880 1711-000001" />
          </Field>
        </div>
      </FormSection>

      <FormSection title="Known basics (creates initial memory)">
        <div className="grid grid-cols-1 gap-gutter-md">
          <Field label="Known allergies" error={fieldErrors.allergies}>
            <TextInput name="allergies" type="text" placeholder="e.g. Penicillin, Sulfa (comma-separated)" />
          </Field>
          <Field label="Current medications" error={fieldErrors.medications}>
            <TextInput name="medications" type="text" placeholder="e.g. Metformin 500mg, Amlodipine 5mg" />
          </Field>
          <Field label="Primary doctor (owner)" error={fieldErrors.primary_doctor_id}>
            <Select
              name="primary_doctor_id"
              defaultValue={defaultOwnerId ?? ""}
              options={[{ value: "", label: "Unassigned" }, ...owners.map((o) => ({ value: o.id, label: o.name }))]}
            />
          </Field>
          <Field label="Notes" error={fieldErrors.notes}>
            <Textarea name="notes" rows={3} placeholder="Optional intake context or baseline clinical notes…" />
          </Field>
        </div>
      </FormSection>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-gutter-sm pt-gutter-md border-t border-light-outline">
        <Button href="/patients" variant="outline-md">
          Cancel
        </Button>
        <Button type="submit" name="intent" value="save" disabled={pending} variant="soft">
          {pending ? "Saving…" : "Save patient"}
        </Button>
        <Button type="submit" name="intent" value="note" disabled={pending} variant="primary-lg">
          Save and add first visit note
        </Button>
      </div>
    </form>
  );
}

/** Edit patient form and danger zone (Stitch screen 11). Patches /api/patients/[id]. */
export function EditPatientForm({ patient }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  async function onSubmit(event) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const body = {
      full_name: read(form, "full_name"),
      dob: read(form, "dob"),
      phone: read(form, "phone"),
      emergency_contact: read(form, "emergency_contact"),
    };

    const local = checkBasics(body);
    if (Object.keys(local).length) {
      setFieldErrors(local);
      setError("Please fix the highlighted fields.");
      return;
    }

    setFieldErrors({});
    setPending(true);
    const result = await requestJson(`/api/patients/${patient.id}`, { method: "PATCH", body });
    if (!result.ok) {
      setPending(false);
      setFieldErrors({
        ...result.error.fields,
        emergency_contact:
          result.error.fields.emergency_contact_phone ??
          result.error.fields.emergency_contact_name ??
          result.error.fields.emergency_contact_relation,
      });
      setError(result.error.message);
      return;
    }
    router.push(`/patients/${patient.id}`);
    router.refresh();
  }

  async function setArchived(archived) {
    if (archived && !window.confirm(`Archive ${patient.name}? They will be hidden from active lists.`)) return;
    setError("");
    setPending(true);
    const result = await requestJson(`/api/patients/${patient.id}`, { method: "PATCH", body: { archived } });
    if (!result.ok) {
      setPending(false);
      setError(result.error.message);
      return;
    }
    router.push(archived ? "/patients" : `/patients/${patient.id}`);
    router.refresh();
  }

  return (
    <>
      <form
        onSubmit={onSubmit}
        onChange={clearFieldError(setFieldErrors)}
        noValidate
        className="bg-light-surface border border-light-outline rounded-lg p-gutter-lg lg:p-gutter-xl shadow-sm flex flex-col gap-gutter-lg"
      >
        <FormAlert>{error}</FormAlert>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <Field label="Full name" className="sm:col-span-2" error={fieldErrors.full_name}>
            <TextInput name="full_name" type="text" defaultValue={patient.name} required />
          </Field>
          <Field label="Date of birth" error={fieldErrors.dob}>
            <TextInput name="dob" type="date" defaultValue={patient.dobIso} />
          </Field>
          <Field label="Phone" error={fieldErrors.phone}>
            <TextInput name="phone" type="tel" defaultValue={patient.phoneRaw} />
          </Field>
          <Field
            label="Emergency contact"
            className="sm:col-span-2"
            hint="Format: Name (Relation) · phone"
            error={fieldErrors.emergency_contact}
          >
            <TextInput name="emergency_contact" type="text" defaultValue={patient.emergencyFull === "—" ? "" : patient.emergencyFull} />
          </Field>
        </div>
        <div className="flex items-center justify-end gap-gutter-sm pt-gutter-md border-t border-light-outline">
          <Button href={`/patients/${patient.id}`} variant="outline-md">
            Cancel
          </Button>
          <Button type="submit" disabled={pending} variant="primary-lg">
            {pending ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </form>

      <section className="bg-danger-container/40 border border-danger/30 rounded-lg p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <h2 className="font-title text-title-md text-on-danger-container">Danger zone</h2>
          <p className="text-body-md text-light-on-surface-subtle">
            {patient.archived
              ? "This patient is archived and hidden from active lists. Restore to bring them back."
              : "Archiving hides this patient from active lists while keeping their memory audit trail."}
          </p>
        </div>
        {patient.archived ? (
          <Button variant="outline-md" disabled={pending} onClick={() => setArchived(false)} className="shrink-0 py-2.5">
            Restore patient
          </Button>
        ) : (
          <Button variant="danger" disabled={pending} onClick={() => setArchived(true)} className="shrink-0 py-2.5">
            Archive patient
          </Button>
        )}
      </section>
    </>
  );
}
