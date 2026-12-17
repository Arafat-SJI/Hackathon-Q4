import Button from "@/components/ui/Button";
import {
  MemoryChart,
  NeedsReview,
  PrimaryKpis,
  QualityKpis,
  RecentActivity,
  RecentPatients,
  UpcomingFollowUps,
} from "@/components/dashboard/DashboardPanels";
import { getPageContext } from "@/lib/auth/page-context";
import { getDashboard } from "@/lib/db/dashboard";

export const metadata = { title: "Dashboard · Clinic Decision Memory" };

export default async function DashboardPage() {
  const ctx = await getPageContext();
  const data = await getDashboard(ctx);
  const { meta, quickPatientId } = data;

  const noteHref = quickPatientId ? `/patients/${quickPatientId}/notes/new` : "/patients";
  const chatHref = quickPatientId ? `/patients/${quickPatientId}/chat` : "/patients";

  return (
    <main className="dot-bg flex-1 p-gutter-md lg:p-gutter-lg w-full">
      <div className="max-w-7xl mx-auto flex flex-col gap-gutter-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-background">{meta.greeting}</h1>
            <p className="text-body-md text-light-on-surface-subtle">
              {meta.date} · {meta.awaiting} {meta.awaiting === 1 ? "item" : "items"} awaiting clinical verification
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <Button href="/patients/new" variant="action-outline" icon="user-plus">
              Add patient
            </Button>
            <Button href={noteHref} variant="action-primary" icon="file-plus">
              Add visit note
            </Button>
            <Button href={chatHref} variant="ai" icon="sparkles" iconClassName="w-4 h-4 text-accent">
              Ask the copilot
            </Button>
          </div>
        </div>

        <PrimaryKpis primaryKpis={data.primaryKpis} />
        <QualityKpis qualityKpis={data.qualityKpis} />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
          <NeedsReview reviewItems={data.reviewItems} total={data.reviewTotal} />
          <UpcomingFollowUps upcomingFollowUps={data.upcomingFollowUps} />
          <RecentActivity recentActivity={data.recentActivity} />
          <RecentPatients recentPatientRows={data.recentPatientRows} />
          <MemoryChart memoryBars={data.memoryBars} />
        </div>
      </div>
    </main>
  );
}
