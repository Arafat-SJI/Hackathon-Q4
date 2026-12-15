import { notFound } from "next/navigation";
import { SavedSession } from "@/components/chat/ChatViews";
import { chats, getChatSession } from "@/data/clinical";
import { patients } from "@/data/patients";

export function generateStaticParams() {
  return patients.flatMap((p) =>
    (chats[p.id]?.sessions ?? []).map((s) => ({ id: p.id, sessionId: s.id })),
  );
}

export const metadata = { title: "Saved copilot session · Clinic Decision Memory" };

export default async function SavedSessionPage({ params }) {
  const { id, sessionId } = await params;
  const session = getChatSession(id, sessionId);
  if (!session) notFound();
  return <SavedSession session={session} />;
}
