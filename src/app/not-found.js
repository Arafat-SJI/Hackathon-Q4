import StatusPage from "@/components/ui/StatusPage";

export const metadata = { title: "Page not found · Clinic Decision Memory" };

export default function NotFound() {
  return (
    <StatusPage
      tone="primary"
      icon="file-search"
      code="404"
      title="Page not found"
      secondaryHref="/"
      secondaryLabel="Go to the home page"
    >
      The patient record or page you are looking for does not exist or may have been archived.
    </StatusPage>
  );
}
