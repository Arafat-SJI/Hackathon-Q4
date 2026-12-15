import { notFound } from "next/navigation";
import { MemoryPanel } from "@/components/memory/MemoryViews";
import { memoryFor } from "@/data/clinical";
import { getPatient, patients } from "@/data/patients";

export function generateStaticParams() {
  return patients.map((p) => ({ id: p.id }));
}

export const metadata = { title: "Memory panel · Clinic Decision Memory" };

export default async function PatientMemoryPage({ params }) {
  const { id } = await params;
  if (!getPatient(id)) notFound();
  return <MemoryPanel patientId={id} items={memoryFor(id)} />;
}
