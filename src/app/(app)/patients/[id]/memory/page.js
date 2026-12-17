import { MemoryPanel } from "@/components/memory/MemoryViews";
import { listMemory } from "@/lib/db/memory";
import { loadTabPatient } from "@/lib/db/patient-tabs";

export const metadata = { title: "Memory panel · Clinic Decision Memory" };

export default async function PatientMemoryPage({ params, searchParams }) {
  const [{ id }, search] = await Promise.all([params, searchParams]);
  const { ctx, patient } = await loadTabPatient(id);
  const q = typeof search.q === "string" ? search.q.slice(0, 80) : "";
  const showForgotten = search.status === "all";
  const { counts, items } = await listMemory(ctx, patient.id, { status: showForgotten ? "all" : "active", q });
  return (
    <MemoryPanel
      patientId={id}
      items={items}
      counts={counts}
      filters={{
        q,
        showForgotten,
        adding: search.add === "1" && !patient.archived,
        selectedId: typeof search.item === "string" ? search.item : null,
      }}
    />
  );
}
