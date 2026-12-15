import PatientsList from "@/components/patients/PatientsList";

export const metadata = { title: "Patients · Clinic Decision Memory" };

export default function PatientsPage() {
  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-lg max-w-7xl w-full mx-auto flex flex-col gap-gutter-lg">
      <PatientsList />
    </main>
  );
}
