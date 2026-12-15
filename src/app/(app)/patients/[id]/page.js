import { notFound } from "next/navigation";
import PatientHeader from "@/components/layout/PatientHeader";
import PatientOverview from "@/components/patients/PatientOverview";
import { getPatient, patients } from "@/data/patients";

export function generateStaticParams() {
  return patients.map((p) => ({ id: p.id }));
}

export const metadata = { title: "Patient overview · Clinic Decision Memory" };

export default async function PatientOverviewPage({ params }) {
  const { id } = await params;
  const patient = getPatient(id);
  if (!patient) notFound();

  return (
    <>
      <PatientHeader patient={patient} active="overview" />
      <PatientOverview patient={patient} />
    </>
  );
}
