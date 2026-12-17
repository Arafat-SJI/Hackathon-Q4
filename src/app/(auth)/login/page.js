import Link from "next/link";
import AuthSplit from "@/components/auth/AuthSplit";
import LoginForm from "@/components/auth/LoginForm";

export const metadata = { title: "Sign in · Clinic Decision Memory" };

const DEMO_ROLES = [
  { role: "Doctor", name: "Dr. Karim Ahmed", email: "karim.ahmed@dhakaclinic.org" },
  { role: "Nurse", name: "Sadia Islam", email: "sadia.islam@dhakaclinic.org" },
  { role: "Admin", name: "Tanvir Rahman", email: "tanvir@dhakaclinic.org" },
];

export default function LoginPage() {
  const demoPassword = process.env.DEMO_STAFF_PASSWORD ?? "";
  const demoAccounts = demoPassword
    ? DEMO_ROLES.map((account) => ({ ...account, password: demoPassword }))
    : [];

  return (
    <AuthSplit
      badge="Persistent Clinical Context"
      headline="Every visit note remembered before the next answer."
      description="Sign in to access structured patient memory, allergy alerts, and citation-backed copilot recall."
      extraBlob
    >
      <LoginForm demoAccounts={demoAccounts} />
      <p className="text-body-md text-light-on-surface-subtle text-center">
        New to Clinic Decision Memory?{" "}
        <Link href="/signup" className="text-primary font-medium hover:underline">
          Create an account
        </Link>
      </p>
    </AuthSplit>
  );
}
