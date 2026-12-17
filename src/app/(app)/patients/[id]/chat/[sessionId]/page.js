import { notFound } from "next/navigation";
import { SavedSession } from "@/components/chat/ChatViews";
import { getChatSession, getSavedSession } from "@/lib/db/chat";
import { loadTabPatient } from "@/lib/db/patient-tabs";

export const metadata = { title: "Saved copilot session · Clinic Decision Memory" };

export default async function SavedSessionPage({ params }) {
  const { id, sessionId } = await params;
  const { ctx, patient } = await loadTabPatient(id);
  const session = await getChatSession(ctx, sessionId, patient.id);
  if (!session) notFound();
  return <SavedSession session={await getSavedSession(ctx, session, patient.id)} />;
}
