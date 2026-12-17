import { notFound } from "next/navigation";
import PatientHeader from "@/components/layout/PatientHeader";
import PatientOverview from "@/components/patients/PatientOverview";
import { getPageContext } from "@/lib/auth/page-context";
import { getPatient, getPatientOverview } from "@/lib/db/patients";

export const metadata = { title: "Patient overview · Clinic Decision Memory" };

export default async function PatientOverviewPage({ params }) {
  const { id } = await params;
  const ctx = await getPageContext();
  const patient = await getPatient(ctx, id);
  if (!patient) notFound();
  const overview = await getPatientOverview(ctx, patient);

  return (
    <>
      <PatientHeader patient={patient} active="overview" showAllergyBanner={ctx.clinic.settings?.show_allergy_banner !== false} />
      <PatientOverview patient={patient} overview={overview} />
    </>
  );
}
