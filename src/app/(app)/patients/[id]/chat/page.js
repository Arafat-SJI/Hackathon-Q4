import { notFound } from "next/navigation";
import { ChatWorkspace } from "@/components/chat/ChatViews";
import { chats } from "@/data/clinical";
import { getPatient, patients } from "@/data/patients";

export function generateStaticParams() {
  return patients.map((p) => ({ id: p.id }));
}

export const metadata = { title: "Copilot · Clinic Decision Memory" };

export default async function PatientChatPage({ params }) {
  const { id } = await params;
  const patient = getPatient(id);
  if (!patient) notFound();
  return <ChatWorkspace patient={patient} chat={chats[id]} />;
}
