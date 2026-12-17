import { ClinicSettings } from "@/components/settings/SettingsViews";
import { getPageContext } from "@/lib/auth/page-context";
import { getClinicSettings } from "@/lib/db/settings";

export const metadata = { title: "Clinic settings · Clinic Decision Memory" };

export default async function ClinicSettingsPage() {
  const ctx = await getPageContext();
  const { clinic, staff, canEdit } = await getClinicSettings(ctx);
  return <ClinicSettings clinic={clinic} staff={staff} canEdit={canEdit} />;
}
