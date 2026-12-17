import { Suspense } from "react";
import { ClinicFollowUps } from "@/components/follow-ups/FollowUpViews";
import { TableSkeleton } from "@/components/ui/Skeleton";
import { getPageContext } from "@/lib/auth/page-context";
import { FOLLOW_UP_FILTERS, listClinicFollowUps, listStaffOptions } from "@/lib/db/follow-ups";

export const metadata = { title: "Follow-ups · Clinic Decision Memory" };

const pick = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback);

async function FollowUpsContent({ searchParams }) {
  const search = await searchParams;
  const ctx = await getPageContext();
  const filters = {
    status: pick(search.status, FOLLOW_UP_FILTERS.status, "open"),
    owner: typeof search.owner === "string" ? search.owner : "",
    range: pick(search.range, FOLLOW_UP_FILTERS.range, "all"),
  };
  const [{ kpis, rows }, staff] = await Promise.all([listClinicFollowUps(ctx, filters), listStaffOptions(ctx)]);
  return <ClinicFollowUps view={{ kpis, rows, filters, staff }} />;
}

export default function FollowUpsPage({ searchParams }) {
  return (
    <Suspense fallback={<TableSkeleton rows={6} />}>
      <FollowUpsContent searchParams={searchParams} />
    </Suspense>
  );
}
