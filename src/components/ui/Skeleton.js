/**
 * Reusable aesthetic skeleton loaders matching the Clinic Decision Memory
 * Stitch design tokens (surfaces, outlines, radii, and spacing).
 */

export function Skeleton({ className = "" }) {
  return <div aria-hidden="true" className={`skeleton rounded-md ${className}`} />;
}

export function PageHeaderSkeleton({ hasAction = true }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
      <div className="space-y-2">
        <Skeleton className="h-3.5 w-28 rounded-full" />
        <Skeleton className="h-8 w-56 sm:w-72" />
        <Skeleton className="h-4 w-72 sm:w-96 max-w-full" />
      </div>
      {hasAction && <Skeleton className="h-10 w-36 rounded-md shrink-0" />}
    </div>
  );
}

export function StatCardsSkeleton({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="rounded-lg border border-light-outline bg-light-surface/90 p-gutter-md space-y-3"
        >
          <div className="flex items-center justify-between">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-8 w-8 rounded-md" />
          </div>
          <Skeleton className="h-7 w-16" />
          <Skeleton className="h-3 w-32" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 6, maxWidth = "max-w-7xl" }) {
  return (
    <main
      aria-busy="true"
      aria-label="Loading"
      className={`flex-1 p-gutter-md lg:p-gutter-lg ${maxWidth} w-full mx-auto space-y-gutter-lg`}
    >
      <PageHeaderSkeleton />
      <div className="flex flex-wrap items-center gap-gutter-sm">
        <Skeleton className="h-10 flex-1 min-w-52 max-w-sm" />
        <Skeleton className="h-10 w-28" />
        <Skeleton className="h-10 w-28" />
      </div>
      <div className="rounded-lg border border-light-outline bg-light-surface/90 overflow-hidden">
        <div className="border-b border-light-outline bg-light-surface-subtle/60 px-gutter-md py-3 flex items-center gap-gutter-md">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-3.5 w-24 hidden sm:block" />
          <Skeleton className="h-3.5 w-28 hidden md:block" />
          <Skeleton className="h-3.5 w-20 ml-auto" />
        </div>
        <div className="divide-y divide-light-outline/80">
          {Array.from({ length: rows }).map((_, index) => (
            <div key={index} className="px-gutter-md py-3.5 flex items-center gap-gutter-md">
              <Skeleton className="h-9 w-9 rounded-full shrink-0" />
              <div className="flex-1 min-w-0 space-y-1.5">
                <Skeleton className="h-4 w-44 max-w-[70%]" />
                <Skeleton className="h-3 w-64 max-w-[90%]" />
              </div>
              <Skeleton className="h-6 w-20 rounded-full hidden sm:block shrink-0" />
              <Skeleton className="h-8 w-16 rounded-md shrink-0" />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

export function DashboardSkeleton() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading dashboard"
      className="flex-1 p-gutter-md lg:p-gutter-lg max-w-7xl w-full mx-auto space-y-gutter-lg"
    >
      <PageHeaderSkeleton />
      <StatCardsSkeleton count={4} />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-md">
        <div className="lg:col-span-2 rounded-lg border border-light-outline bg-light-surface/90 p-gutter-md space-y-gutter-md">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-20" />
          </div>
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="flex items-center gap-3 py-1">
                <Skeleton className="h-9 w-9 rounded-full shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-4 w-48 max-w-[75%]" />
                  <Skeleton className="h-3 w-72 max-w-[90%]" />
                </div>
                <Skeleton className="h-6 w-16 rounded-full shrink-0" />
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-lg border border-light-outline bg-light-surface/90 p-gutter-md space-y-gutter-md">
          <Skeleton className="h-5 w-36" />
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="rounded-md border border-light-outline/70 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-5 w-16 rounded-full" />
                </div>
                <Skeleton className="h-3 w-full" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}

export function PatientWorkspaceSkeleton() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading patient workspace"
      className="flex-1 p-gutter-md lg:p-gutter-lg max-w-7xl w-full mx-auto space-y-gutter-lg"
    >
      <div className="rounded-lg border border-light-outline bg-light-surface/90 p-gutter-md space-y-gutter-md">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
          <div className="flex items-center gap-3">
            <Skeleton className="h-12 w-12 rounded-full shrink-0" />
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Skeleton className="h-6 w-44" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
              <Skeleton className="h-3.5 w-60 max-w-full" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-28 rounded-md" />
            <Skeleton className="h-9 w-32 rounded-md" />
          </div>
        </div>
        <div className="flex items-center gap-2 pt-2 border-t border-light-outline/70 overflow-hidden">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-8 w-24 rounded-md shrink-0" />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-md">
        <div className="lg:col-span-2 space-y-gutter-md">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="rounded-lg border border-light-outline bg-light-surface/90 p-gutter-md space-y-3"
            >
              <div className="flex items-center justify-between">
                <Skeleton className="h-5 w-36" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
            </div>
          ))}
        </div>
        <div className="rounded-lg border border-light-outline bg-light-surface/90 p-gutter-md space-y-3 h-fit">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-9 w-full rounded-md mt-2" />
        </div>
      </div>
    </main>
  );
}

export function SearchSkeleton() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading search"
      className="flex-1 p-gutter-md lg:p-gutter-lg max-w-5xl w-full mx-auto space-y-gutter-lg"
    >
      <PageHeaderSkeleton hasAction={false} />
      <div className="rounded-lg border border-light-outline bg-light-surface/90 p-gutter-md space-y-3">
        <Skeleton className="h-11 w-full" />
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-7 w-20 rounded-full" />
          ))}
        </div>
      </div>
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-lg border border-light-outline bg-light-surface/90 p-gutter-md space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-5 w-20 rounded-full" />
            </div>
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-3.5 w-2/3" />
          </div>
        ))}
      </div>
    </main>
  );
}

export function AppPageSkeleton() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading page"
      className="flex-1 p-gutter-md lg:p-gutter-lg max-w-7xl w-full mx-auto space-y-gutter-lg"
    >
      <PageHeaderSkeleton />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-lg border border-light-outline bg-light-surface/90 p-gutter-md space-y-3"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="h-5 w-36" />
              <Skeleton className="h-5 w-14 rounded-full" />
            </div>
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
          </div>
        ))}
      </div>
    </main>
  );
}

export function SidebarSkeleton() {
  return (
    <aside
      aria-hidden="true"
      className="hidden md:flex md:flex-col md:w-20 lg:w-64 shrink-0 border-r border-light-outline bg-light-surface/85 p-gutter-md gap-gutter-md"
    >
      <div className="flex items-center gap-2.5">
        <Skeleton className="h-9 w-9 rounded-md shrink-0" />
        <Skeleton className="h-5 w-32 hidden lg:block" />
      </div>
      <div className="space-y-2 mt-2">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-9 w-full rounded-md" />
        ))}
      </div>
    </aside>
  );
}

export function AuthCardSkeleton() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading"
      className="min-h-screen flex items-center justify-center p-gutter-md"
    >
      <div className="w-full max-w-md rounded-lg border border-light-outline bg-light-surface/90 p-gutter-lg space-y-gutter-md shadow-sm">
        <div className="flex items-center gap-3">
          <Skeleton className="h-9 w-9 rounded-md shrink-0" />
          <div className="space-y-1.5 flex-1">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-3.5 w-28" />
          </div>
        </div>
        <div className="space-y-3 pt-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-11 w-full rounded-md" />
        </div>
      </div>
    </main>
  );
}
