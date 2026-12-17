import Link from "next/link";
import AuthCard from "@/components/auth/AuthCard";
import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";
import Icon from "@/components/ui/Icon";

export const metadata = { title: "Forgot password · Clinic Decision Memory" };

export default function ForgotPasswordPage() {
  return (
    <AuthCard icon="key-round" title="Forgot password">
      <p className="text-body-md text-light-on-surface-subtle">
        Enter your work email and we will send a secure link to reset your password.
      </p>
      <ForgotPasswordForm />
      <Link href="/login" className="inline-flex items-center justify-center gap-1.5 text-label-md text-primary hover:underline">
        <Icon name="arrow-left" className="w-4 h-4" />
        <span>Back to sign in</span>
      </Link>
    </AuthCard>
  );
}
