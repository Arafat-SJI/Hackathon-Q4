import { ProfileSettings } from "@/components/settings/SettingsViews";
import { getPageContext } from "@/lib/auth/page-context";
import { getOwnProfile } from "@/lib/db/settings";

export const metadata = { title: "Profile settings · Clinic Decision Memory" };

export default async function ProfileSettingsPage() {
  const ctx = await getPageContext();
  const profile = await getOwnProfile(ctx);
  return <ProfileSettings profile={profile} />;
}
