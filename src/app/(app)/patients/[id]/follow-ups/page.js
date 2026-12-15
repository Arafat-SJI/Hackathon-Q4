import { notFound } from "next/navigation";
import { PatientFollowUps } from "@/components/follow-ups/FollowUpViews";
import { followUpsFor } from "@/data/clinical";
import { getPatient, patients } from "@/data/patients";

export function generateStaticParams() {
  return patients.map((p) => ({ id: p.id }));
}

export const metadata = { title: "Patient follow-ups · Clinic Decision Memory" };

export default async function PatientFollowUpsPage({ params }) {
  const { id } = await params;
  if (!getPatient(id)) notFound();
  return <PatientFollowUps items={followUpsFor(id)} />;
}
