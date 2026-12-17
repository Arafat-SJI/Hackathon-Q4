import AppTopBar from "@/components/layout/AppTopBar";
import { getPageContext } from "@/lib/auth/page-context";
import { requireProfile, roleLabel } from "@/lib/auth/session";
import { listChatChrome } from "@/lib/db/chat";
import { listMemoryChrome } from "@/lib/db/memory";
import { listNoteChrome } from "@/lib/db/notes";
import { listPatientChrome, nextPatientCode } from "@/lib/db/patients";

// Server wrappers that read the signed-in profile (dynamic, so they live inside
// <Suspense> in the app layout) and hand plain props to the client shell pieces.

/** Top bar with the real user name, role and avatar, plus patient names for titles/breadcrumbs. */
export async function AppTopBarWithUser() {
  const ctx = await getPageContext();
  const { profile } = ctx;
  const [patients, nextCode, notes, memory, chats] = await Promise.all([
    listPatientChrome(ctx),
    nextPatientCode(ctx),
    listNoteChrome(ctx),
    listMemoryChrome(ctx),
    listChatChrome(ctx),
  ]);
  const userName = profile.full_name || profile.email || "Signed-in user";
  return (
    <AppTopBar
      user={{
        name: userName,
        role: roleLabel(profile.role),
        avatar: profile.avatar_url || null,
      }}
      chromeData={{ patients, nextPatientCode: nextCode, notes, memory, chats, userName }}
    />
  );
}

/**
 * Guards every page in the (app) group: signed out → /login, inactive →
 * /access-denied, not onboarded → /onboarding. Renders children once allowed.
 */
export async function ProfileGate({ children }) {
  await requireProfile();
  return children;
}
