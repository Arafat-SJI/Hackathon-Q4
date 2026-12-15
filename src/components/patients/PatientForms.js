import Button from "@/components/ui/Button";
import { Field, Select, TextInput, Textarea } from "@/components/ui/Field";
import { nextPatientCode } from "@/data/patients";

function FormSection({ title, children }) {
  return (
    <section className="flex flex-col gap-gutter-md">
      <h2 className="font-title text-title-lg text-light-on-surface border-b border-light-outline pb-2">{title}</h2>
      {children}
    </section>
  );
}

/** Add patient form (Stitch screen 09). Visual only. */
export function NewPatientForm() {
  return (
    <form className="bg-light-surface border border-light-outline rounded-lg p-gutter-lg lg:p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
      <FormSection title="Basic information">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <Field label="Full name" className="sm:col-span-2">
            <TextInput type="text" placeholder="e.g. Tariqul Islam" />
          </Field>
          <Field label="Date of birth">
            <TextInput type="date" />
          </Field>
          <Field label="Sex">
            <Select options={["Female", "Male", "Other"]} />
          </Field>
          <Field label="Phone">
            <TextInput type="tel" placeholder="+880 1711-000000" />
          </Field>
          <Field label="Email (optional)">
            <TextInput type="email" placeholder="patient@example.com" />
          </Field>
          <Field label="Patient ID" className="sm:col-span-2">
            <TextInput type="text" defaultValue={nextPatientCode} mono />
          </Field>
        </div>
      </FormSection>

      <FormSection title="Emergency contact">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
          <Field label="Contact name">
            <TextInput type="text" placeholder="e.g. Tariq Rahman" />
          </Field>
          <Field label="Relation">
            <TextInput type="text" placeholder="e.g. Spouse" />
          </Field>
          <Field label="Emergency phone">
            <TextInput type="tel" placeholder="+880 1711-000001" />
          </Field>
        </div>
      </FormSection>

      <FormSection title="Known basics (creates initial memory)">
        <div className="grid grid-cols-1 gap-gutter-md">
          <Field label="Known allergies">
            <TextInput type="text" placeholder="e.g. Penicillin, Sulfa (comma-separated)" />
          </Field>
          <Field label="Current medications">
            <TextInput type="text" placeholder="e.g. Metformin 500mg, Amlodipine 5mg" />
          </Field>
          <Field label="Primary doctor (owner)">
            <Select options={["Dr. Karim Ahmed", "Nurse Sadia Islam"]} />
          </Field>
          <Field label="Notes">
            <Textarea rows={3} placeholder="Optional intake context or baseline clinical notes…" />
          </Field>
        </div>
      </FormSection>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-gutter-sm pt-gutter-md border-t border-light-outline">
        <Button href="/patients" variant="outline-md">
          Cancel
        </Button>
        <Button variant="soft">Save patient</Button>
        <Button href="/patients/ayesha-rahman/notes/new" variant="primary-lg">
          Save and add first visit note
        </Button>
      </div>
    </form>
  );
}

/** Edit patient form and danger zone (Stitch screen 11). Visual only. */
export function EditPatientForm({ patient }) {
  return (
    <>
      <form className="bg-light-surface border border-light-outline rounded-lg p-gutter-lg lg:p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <Field label="Full name" className="sm:col-span-2">
            <TextInput type="text" defaultValue={patient.name} />
          </Field>
          <Field label="Date of birth">
            <TextInput type="date" defaultValue={patient.dobIso} />
          </Field>
          <Field label="Phone">
            <TextInput type="tel" defaultValue={patient.phone} />
          </Field>
          <Field label="Emergency contact" className="sm:col-span-2">
            <TextInput type="text" defaultValue={patient.emergencyFull} />
          </Field>
        </div>
        <div className="flex items-center justify-end gap-gutter-sm pt-gutter-md border-t border-light-outline">
          <Button href={`/patients/${patient.id}`} variant="outline-md">
            Cancel
          </Button>
          <Button href={`/patients/${patient.id}`} variant="primary-lg">
            Save changes
          </Button>
        </div>
      </form>

      <section className="bg-danger-container/40 border border-danger/30 rounded-lg p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div>
          <h2 className="font-title text-title-md text-on-danger-container">Danger zone</h2>
          <p className="text-body-md text-light-on-surface-subtle">
            Archiving hides this patient from active lists while keeping their memory audit trail.
          </p>
        </div>
        <Button variant="danger" className="shrink-0 py-2.5">
          Archive patient
        </Button>
      </section>
    </>
  );
}
