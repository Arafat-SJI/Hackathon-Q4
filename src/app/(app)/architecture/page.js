import ArchitectureOverview from "@/components/architecture/ArchitectureOverview";
import { getPageContext } from "@/lib/auth/page-context";
import { getArchitectureStatus } from "@/lib/db/architecture";

export const metadata = { title: "Architecture · Clinic Decision Memory" };

export default async function ArchitecturePage() {
  const ctx = await getPageContext();
  const status = await getArchitectureStatus(ctx);
  return <ArchitectureOverview status={status} />;
}
