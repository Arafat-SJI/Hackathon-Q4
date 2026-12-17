import { Suspense } from "react";
import AppSidebar from "@/components/layout/AppSidebar";
import MobileBottomNav from "@/components/layout/MobileBottomNav";
import { AppTopBarWithUser, ProfileGate } from "@/components/layout/ShellUser";
import { AppPageSkeleton, SidebarSkeleton } from "@/components/ui/Skeleton";

// Signed-in shell: sidebar (collapsed on tablet), sticky top bar and the mobile
// dock. Every page under (app) renders inside this layout, so pages never
// repeat the shell. The root footer (disclaimer) is offset by `data-app-shell`.
//
// The three shell pieces read the pathname on the client, which can suspend for
// routes with dynamic params, so each sits in its own <Suspense> boundary.
//
// Auth: the proxy redirects signed-out visitors; ProfileGate (server) finishes the
// job with DB-backed checks (onboarding, inactive accounts) and the top bar shows
// the real signed-in user. Both read cookies, so they stream inside <Suspense>.
export default function AppLayout({ children }) {
  return (
    <div data-app-shell className="flex flex-1 min-h-0">
      <Suspense fallback={<SidebarSkeleton />}>
        <AppSidebar />
      </Suspense>
      <div className="flex-1 flex flex-col min-w-0">
        <Suspense fallback={null}>
          <AppTopBarWithUser />
        </Suspense>
        <Suspense fallback={<AppPageSkeleton />}>
          <ProfileGate>{children}</ProfileGate>
        </Suspense>
      </div>
      <Suspense fallback={null}>
        <MobileBottomNav />
      </Suspense>
    </div>
  );
}
