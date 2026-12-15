import { Suspense } from "react";
import AppSidebar from "@/components/layout/AppSidebar";
import AppTopBar from "@/components/layout/AppTopBar";
import MobileBottomNav from "@/components/layout/MobileBottomNav";

// Signed-in shell: sidebar (collapsed on tablet), sticky top bar and the mobile
// dock. Every page under (app) renders inside this layout, so pages never
// repeat the shell. The root footer (disclaimer) is offset by `data-app-shell`.
//
// The three shell pieces read the pathname on the client, which can suspend for
// routes with dynamic params, so each sits in its own <Suspense> boundary.
export default function AppLayout({ children }) {
  return (
    <div data-app-shell className="flex flex-1 min-h-0">
      <Suspense fallback={<aside className="hidden md:block md:w-20 lg:w-64 shrink-0 border-r border-light-outline bg-light-surface/85" />}>
        <AppSidebar />
      </Suspense>
      <div className="flex-1 flex flex-col min-w-0">
        <Suspense fallback={null}>
          <AppTopBar />
        </Suspense>
        {children}
      </div>
      <Suspense fallback={null}>
        <MobileBottomNav />
      </Suspense>
    </div>
  );
}
