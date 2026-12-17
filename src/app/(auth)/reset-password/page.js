import Link from "next/link";
import AuthCard from "@/components/auth/AuthCard";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";
import Icon from "@/components/ui/Icon";

export const metadata = { title: "Set new password · Clinic Decision Memory" };

export default function ResetPasswordPage() {
  return (
    <AuthCard icon="shield-check" title="Set new password">
      <ResetPasswordForm />
      <Link href="/login" className="inline-flex items-center justify-center gap-1.5 text-label-md text-primary hover:underline">
        <span>Go to sign in</span>
        <Icon name="arrow-right" className="w-4 h-4" />
      </Link>
    </AuthCard>
  );
}
