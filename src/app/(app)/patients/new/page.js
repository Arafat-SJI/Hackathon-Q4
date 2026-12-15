import { NewPatientForm } from "@/components/patients/PatientForms";

export const metadata = { title: "Add patient · Clinic Decision Memory" };

export default function NewPatientPage() {
  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl max-w-3xl w-full mx-auto">
      <NewPatientForm />
    </main>
  );
}
