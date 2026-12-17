import { notFound } from "next/navigation";
import { EditPatientForm } from "@/components/patients/PatientForms";
import { getPageContext } from "@/lib/auth/page-context";
import { getPatient } from "@/lib/db/patients";

export const metadata = { title: "Edit patient · Clinic Decision Memory" };

export default async function EditPatientPage({ params }) {
  const { id } = await params;
  const ctx = await getPageContext();
  const patient = await getPatient(ctx, id);
  if (!patient) notFound();

  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl max-w-3xl w-full mx-auto flex flex-col gap-gutter-lg">
      <EditPatientForm patient={patient} />
    </main>
  );
}
