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
import { dashboardMeta } from "@/data/dashboard";

export const metadata = { title: "Dashboard · Clinic Decision Memory" };

export default function DashboardPage() {
  return (
    <main className="dot-bg flex-1 p-gutter-md lg:p-gutter-lg w-full">
      <div className="max-w-7xl mx-auto flex flex-col gap-gutter-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-background">{dashboardMeta.greeting}</h1>
            <p className="text-body-md text-light-on-surface-subtle">
              {dashboardMeta.date} · {dashboardMeta.awaiting} items awaiting clinical verification
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <Button href="/patients/new" variant="action-outline" icon="user-plus">
              Add patient
            </Button>
            <Button href="/patients/ayesha-rahman/notes/new" variant="action-primary" icon="file-plus">
              Add visit note
            </Button>
            <Button href="/patients/ayesha-rahman/chat" variant="ai" icon="sparkles" iconClassName="w-4 h-4 text-accent">
              Ask the copilot
            </Button>
          </div>
        </div>

        <PrimaryKpis />
        <QualityKpis />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
          <NeedsReview />
          <UpcomingFollowUps />
          <RecentActivity />
          <RecentPatients />
          <MemoryChart />
        </div>
      </div>
    </main>
  );
}
