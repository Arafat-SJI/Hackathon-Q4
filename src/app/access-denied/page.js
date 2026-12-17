import { Suspense } from "react";
import StatusPage from "@/components/ui/StatusPage";
import { getCurrentProfile } from "@/lib/auth/session";

export const metadata = { title: "Access denied · Clinic Decision Memory" };

const DEFAULT_MESSAGE =
  "You don't have access to this patient or page. Contact your Clinic Admin if you need permissions.";

function Denied({ message, actionHref, actionLabel }) {
  return (
    <StatusPage
      tone="danger"
      icon="shield-alert"
      code="403 · Restricted"
      title="Access denied"
      actionHref={actionHref}
      actionLabel={actionLabel}
    >
      {message}
    </StatusPage>
  );
}

// Reads the session and ?reason= to pick the right message and action.
async function AccessDeniedContent({ searchParams }) {
  const [{ reason }, { user, profile }] = await Promise.all([searchParams, getCurrentProfile()]);

  if (!user) {
    return <Denied message={DEFAULT_MESSAGE} actionHref="/login" actionLabel="Sign in" />;
  }
  if (reason === "inactive" || profile?.is_active === false) {
    return (
      <Denied
        message="Your account has been deactivated. Contact your Clinic Admin to restore access."
        actionHref="/login"
        actionLabel="Back to sign in"
      />
    );
  }
  if (!profile?.clinic_id) {
    return (
      <Denied
        message="Your account is not linked to a clinic yet. Finish onboarding to continue."
        actionHref="/onboarding"
        actionLabel="Finish onboarding"
      />
    );
  }
  return <Denied message={DEFAULT_MESSAGE} />;
}

export default function AccessDeniedPage({ searchParams }) {
  return (
    <Suspense fallback={<Denied message={DEFAULT_MESSAGE} />}>
      <AccessDeniedContent searchParams={searchParams} />
    </Suspense>
  );
}
