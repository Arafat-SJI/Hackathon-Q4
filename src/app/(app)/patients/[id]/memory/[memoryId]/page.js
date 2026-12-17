import { notFound } from "next/navigation";
import { MemoryActionPanel } from "@/components/memory/MemoryClient";
import { MemoryDetail } from "@/components/memory/MemoryViews";
import { getMemoryDetail, loadMemoryRow } from "@/lib/db/memory";
import { loadTabPatient } from "@/lib/db/patient-tabs";

export const metadata = { title: "Memory item · Clinic Decision Memory" };

const MODES_BY_STATUS = {
  active: ["edit", "forget", "verify"],
  pending_review: ["forget"],
  superseded: ["forget"],
  forgotten: ["restore"],
};

export default async function MemoryItemPage({ params, searchParams }) {
  const [{ id, memoryId }, search] = await Promise.all([params, searchParams]);
  const { ctx, patient } = await loadTabPatient(id);
  const row = await loadMemoryRow(ctx, memoryId, patient.id);
  if (!row) notFound();
  const item = await getMemoryDetail(ctx, row);
  const mode = (MODES_BY_STATUS[row.status] ?? []).includes(search.mode) ? search.mode : null;
  return (
    <MemoryDetail
      patientId={id}
      item={item}
      actionPanel={mode ? <MemoryActionPanel key={mode} item={item} mode={mode} /> : null}
    />
  );
}
