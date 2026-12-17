import { TimelineView } from "@/components/memory/MemoryViews";
import { loadTabPatient } from "@/lib/db/patient-tabs";
import { getTimeline } from "@/lib/db/timeline";

export const metadata = { title: "Decision timeline · Clinic Decision Memory" };

export default async function PatientTimelinePage({ params, searchParams }) {
  const [{ id }, search] = await Promise.all([params, searchParams]);
  const { ctx, patient } = await loadTabPatient(id);
  const blocks = await getTimeline(ctx, patient.id, { showChanges: search.changes !== "0" });
  return <TimelineView blocks={blocks} />;
}
