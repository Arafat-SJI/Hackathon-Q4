import { notFound } from "next/navigation";
import { TimelineView } from "@/components/memory/MemoryViews";
import { timelines } from "@/data/clinical";
import { getPatient, patients } from "@/data/patients";

export function generateStaticParams() {
  return patients.map((p) => ({ id: p.id }));
}

export const metadata = { title: "Decision timeline · Clinic Decision Memory" };

export default async function PatientTimelinePage({ params }) {
  const { id } = await params;
  if (!getPatient(id)) notFound();
  return <TimelineView blocks={timelines[id]} />;
}
