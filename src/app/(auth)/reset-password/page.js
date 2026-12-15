import Link from "next/link";
import AuthCard from "@/components/auth/AuthCard";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import { Field, TextInput } from "@/components/ui/Field";

export const metadata = { title: "Set new password · Clinic Decision Memory" };

export default function ResetPasswordPage() {
  return (
    <AuthCard icon="shield-check" title="Set new password">
      <form className="flex flex-col gap-gutter-md">
        <Field label="New password">
          <TextInput type="password" placeholder="At least 8 characters" />
        </Field>
        <Field label="Confirm new password">
          <TextInput type="password" placeholder="Repeat new password" />
        </Field>
        <Button variant="primary" className="w-full min-h-11 py-2.5">
          Update password
        </Button>
      </form>
      <Link href="/login" className="inline-flex items-center justify-center gap-1.5 text-label-md text-primary hover:underline">
        <span>Go to sign in</span>
        <Icon name="arrow-right" className="w-4 h-4" />
      </Link>
    </AuthCard>
  );
}
