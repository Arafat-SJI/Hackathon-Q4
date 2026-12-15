import Link from "next/link";
import AuthSplit from "@/components/auth/AuthSplit";
import Button from "@/components/ui/Button";
import { Checkbox, Field, Select, TextInput } from "@/components/ui/Field";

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
      <form className="flex flex-col gap-gutter-md">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <Field label="Full name">
            <TextInput type="text" placeholder="Dr. Karim Ahmed" />
          </Field>
          <Field label="Role">
            <Select options={["Doctor", "Nurse", "Clinic Admin"]} />
          </Field>
        </div>
        <Field label="Work email">
          <TextInput type="email" placeholder="karim@clinic.org" />
        </Field>
        <Field label="Clinic name">
          <TextInput type="text" placeholder="Dhanmondi Community Clinic" />
        </Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <Field label="Password">
            <TextInput type="password" placeholder="At least 8 characters" />
          </Field>
          <Field label="Confirm password">
            <TextInput type="password" placeholder="Repeat password" />
          </Field>
        </div>
        <Checkbox defaultChecked className="gap-2.5 cursor-pointer">
          I understand this is a decision-support tool, not a diagnostic system.
        </Checkbox>
        <Button href="/onboarding" variant="primary" className="w-full min-h-11 py-2.5">
          Create account
        </Button>
      </form>
      <p className="text-body-md text-light-on-surface-subtle text-center">
        Already have an account?{" "}
        <Link href="/login" className="text-primary font-medium hover:underline">
          Sign in
        </Link>
      </p>
    </AuthSplit>
  );
}
