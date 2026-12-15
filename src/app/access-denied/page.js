import StatusPage from "@/components/ui/StatusPage";

export const metadata = { title: "Access denied · Clinic Decision Memory" };

export default function AccessDeniedPage() {
  return (
    <StatusPage tone="danger" icon="shield-alert" code="403 · Restricted" title="Access denied">
      You don&apos;t have access to this patient or page. Contact your Clinic Admin if you need permissions.
    </StatusPage>
  );
}
