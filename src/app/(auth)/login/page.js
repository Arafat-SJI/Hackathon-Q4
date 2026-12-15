import Link from "next/link";
import AuthSplit from "@/components/auth/AuthSplit";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import { Checkbox, Field, TextInput, inputClass } from "@/components/ui/Field";

export const metadata = { title: "Sign in · Clinic Decision Memory" };

export default function LoginPage() {
  return (
    <AuthSplit
      badge="Persistent Clinical Context"
      headline="Every visit note remembered before the next answer."
      description="Sign in to access structured patient memory, allergy alerts, and citation-backed copilot recall."
      extraBlob
    >
      <div>
        <h2 className="font-headline text-headline-lg text-light-on-surface">Sign in</h2>
        <p className="text-body-md text-light-on-surface-subtle mt-1">Welcome back to your clinic workspace.</p>
      </div>
      <form className="flex flex-col gap-gutter-md">
        <Field label="Work email">
          <TextInput type="email" defaultValue="karim.ahmed@dhakaclinic.org" placeholder="doctor@clinic.org" />
        </Field>
        <Field label="Password">
          <div className="relative flex items-center">
            <input
              type="password"
              defaultValue="••••••••••••"
              className={`${inputClass} pl-3 pr-10`}
            />
            <button
              type="button"
              aria-label="Show password"
              className="absolute right-2.5 text-light-on-surface-subtle hover:text-light-on-surface"
            >
              <Icon name="eye" className="w-4 h-4" />
            </button>
          </div>
        </Field>
        <div className="flex items-center justify-between text-label-md">
          <Checkbox label="Remember me" defaultChecked className="items-center gap-2" />
          <Link href="/forgot-password" className="text-primary hover:underline">
            Forgot password?
          </Link>
        </div>
        <Button href="/dashboard" variant="primary" className="w-full min-h-11 py-2.5">
          Sign in
        </Button>
      </form>
      <p className="text-body-md text-light-on-surface-subtle text-center">
        New to Clinic Decision Memory?{" "}
        <Link href="/signup" className="text-primary font-medium hover:underline">
          Create an account
        </Link>
      </p>
    </AuthSplit>
  );
}
