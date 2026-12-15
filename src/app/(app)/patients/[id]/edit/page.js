import { notFound } from "next/navigation";
import { EditPatientForm } from "@/components/patients/PatientForms";
import { getPatient, patients } from "@/data/patients";

export function generateStaticParams() {
  return patients.map((p) => ({ id: p.id }));
}

export const metadata = { title: "Edit patient · Clinic Decision Memory" };

export default async function EditPatientPage({ params }) {
  const { id } = await params;
  const patient = getPatient(id);
  if (!patient) notFound();

  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl max-w-3xl w-full mx-auto flex flex-col gap-gutter-lg">
      <EditPatientForm patient={patient} />
    </main>
  );
}
