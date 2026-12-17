import { NewPatientForm } from "@/components/patients/PatientForms";
import { getPageContext } from "@/lib/auth/page-context";
import { listOwners, nextPatientCode } from "@/lib/db/patients";

export const metadata = { title: "Add patient · Clinic Decision Memory" };

export default async function NewPatientPage() {
  const ctx = await getPageContext();
  const [nextCode, owners] = await Promise.all([nextPatientCode(ctx), listOwners(ctx)]);
  const defaultOwnerId = ctx.profile.role === "doctor" ? ctx.user.id : "";

  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl max-w-3xl w-full mx-auto">
      <NewPatientForm nextCode={nextCode} owners={owners} defaultOwnerId={defaultOwnerId} />
    </main>
  );
}
