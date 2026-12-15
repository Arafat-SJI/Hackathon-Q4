import { notFound } from "next/navigation";
import { MemoryDetail } from "@/components/memory/MemoryViews";
import { getMemoryItem, memoryItems } from "@/data/clinical";

export function generateStaticParams() {
  return memoryItems.map((m) => ({ id: m.patientId, memoryId: m.id }));
}

export const metadata = { title: "Memory item · Clinic Decision Memory" };

export default async function MemoryItemPage({ params }) {
  const { id, memoryId } = await params;
  const item = getMemoryItem(id, memoryId);
  if (!item) notFound();
  return <MemoryDetail patientId={id} item={item} />;
}
