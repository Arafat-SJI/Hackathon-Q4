import { Suspense } from "react";
import AuditLog from "@/components/audit/AuditLog";
import { TableSkeleton } from "@/components/ui/Skeleton";
import { getPageContext } from "@/lib/auth/page-context";
import { listAudit, normalizeAuditFilters } from "@/lib/db/audit-log";

export const metadata = { title: "Audit log · Clinic Decision Memory" };

async function AuditContent({ searchParams }) {
  const search = await searchParams;
  const ctx = await getPageContext();
  const filters = normalizeAuditFilters(search);
  const log = await listAudit(ctx, filters);
  const base = new URLSearchParams();
  if (filters.patientId) base.set("patient_id", filters.patientId);
  if (filters.actorId) base.set("actor_id", filters.actorId);
  if (filters.action) base.set("action", filters.action);
  if (filters.range !== "30d") base.set("range", filters.range);
  const pageHref = (page) => {
    const p = new URLSearchParams(base);
    if (page > 1) p.set("page", String(page));
    const s = p.toString();
    return s ? `/audit?${s}` : "/audit";
  };
  return <AuditLog log={log} filters={filters} pageHref={pageHref} />;
}

export default function AuditPage({ searchParams }) {
  return (
    <Suspense fallback={<TableSkeleton rows={8} />}>
      <AuditContent searchParams={searchParams} />
    </Suspense>
  );
}
