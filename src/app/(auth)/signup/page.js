import Link from "next/link";
import AuthSplit from "@/components/auth/AuthSplit";
import SignupForm from "@/components/auth/SignupForm";

export const metadata = { title: "Create account · Clinic Decision Memory" };

export default function SignupPage() {
  return (
    <AuthSplit
      headline="Set up your clinic workspace in minutes."
      description="Role-based access for doctors, nurses, and clinic admins with full memory auditability."
      formWidth="max-w-lg"
      formPadding="lg:p-gutter-xl"
    >
      <div>
        <h2 className="font-headline text-headline-lg text-light-on-surface">Create account</h2>
        <p className="text-body-md text-light-on-surface-subtle mt-1">Join your clinic team on Clinic Decision Memory.</p>
      </div>
      <SignupForm />
      <p className="text-body-md text-light-on-surface-subtle text-center">
        Already have an account?{" "}
        <Link href="/login" className="text-primary font-medium hover:underline">
          Sign in
        </Link>
      </p>
    </AuthSplit>
  );
}
