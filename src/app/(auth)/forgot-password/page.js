import Link from "next/link";
import AuthCard from "@/components/auth/AuthCard";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import { Field, TextInput } from "@/components/ui/Field";

export const metadata = { title: "Forgot password · Clinic Decision Memory" };

export default function ForgotPasswordPage() {
  return (
    <AuthCard icon="key-round" title="Forgot password">
      <p className="text-body-md text-light-on-surface-subtle">
        Enter your work email and we will send a secure link to reset your password.
      </p>
      <form className="flex flex-col gap-gutter-md">
        <Field label="Work email">
          <TextInput type="email" placeholder="doctor@clinic.org" />
        </Field>
        <Button variant="primary" className="w-full min-h-11 py-2.5">
          Send reset link
        </Button>
      </form>
      <div className="p-3 rounded-md bg-success-container border border-success/20 text-on-success-container text-body-md flex items-center gap-2">
        <Icon name="mail-check" className="w-4 h-4 shrink-0" />
        <span>Check your email for a reset link.</span>
      </div>
      <Link href="/login" className="inline-flex items-center justify-center gap-1.5 text-label-md text-primary hover:underline">
        <Icon name="arrow-left" className="w-4 h-4" />
        <span>Back to sign in</span>
      </Link>
    </AuthCard>
  );
}
