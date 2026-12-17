import { ChatWorkspace } from "@/components/chat/ChatViews";
import { getChatWorkspace } from "@/lib/db/chat";
import { loadTabPatient } from "@/lib/db/patient-tabs";

export const metadata = { title: "Copilot · Clinic Decision Memory" };

// Rendering never calls the model; answers are generated only by POST /api/patients/[id]/chat.
export default async function PatientChatPage({ params, searchParams }) {
  const [{ id }, search] = await Promise.all([params, searchParams]);
  const { ctx, patient } = await loadTabPatient(id);
  const chat = await getChatWorkspace(ctx, patient, {
    sessionId: typeof search.session === "string" ? search.session : null,
    fresh: search.new === "1",
  });
  return <ChatWorkspace key={chat.sessionId ?? "new"} patient={patient} chat={chat} />;
}
