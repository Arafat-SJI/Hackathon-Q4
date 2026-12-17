import { Suspense } from "react";
import { redirect } from "next/navigation";
import OnboardingForm from "@/components/auth/OnboardingForm";
import { AuthCardSkeleton } from "@/components/ui/Skeleton";
import { requireProfile } from "@/lib/auth/session";
import { SAMPLE_PATIENT_NAMES } from "@/lib/seed/sample-patients.mjs";

export const metadata = { title: "Welcome · Clinic Decision Memory" };

async function OnboardingContent() {
  const { user, profile, clinic } = await requireProfile({ allowUnonboarded: true });
  if (profile.onboarded_at && profile.clinic_id) redirect("/dashboard");

  const names = SAMPLE_PATIENT_NAMES;
  const sampleList = `${names.slice(0, -1).join(", ")}, and ${names.at(-1)}`;
  const clinicName = clinic?.name ?? user.metadata?.clinic_name ?? "My Clinic";

  return (
    <OnboardingForm
      fullName={profile.full_name ?? user.metadata?.full_name ?? ""}
      role={profile.role}
      clinicName={clinicName}
      sampleList={sampleList}
    />
  );
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={<AuthCardSkeleton />}>
      <OnboardingContent />
    </Suspense>
  );
}
