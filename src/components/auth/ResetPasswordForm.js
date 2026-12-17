"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import { Field, TextInput } from "@/components/ui/Field";
import FormAlert from "@/components/auth/FormAlert";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    const confirm = String(form.get("confirm_password") ?? "");
    if (password.length < 8) return setError("Use at least 8 characters for your password.");
    if (password !== confirm) return setError("Passwords do not match.");

    setPending(true);
    const supabase = createClient();
    const { data } = await supabase.auth.getUser();
    if (!data?.user) {
      setPending(false);
      return setError("This reset link is invalid or has expired. Request a new one.");
    }

    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) {
      setPending(false);
      return setError(updateError.message || "Could not update your password.");
    }

    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <form className="flex flex-col gap-gutter-md" onSubmit={onSubmit} noValidate>
      <FormAlert>{error}</FormAlert>
      <Field label="New password">
        <TextInput
          name="password"
          type="password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          required
        />
      </Field>
      <Field label="Confirm new password">
        <TextInput
          name="confirm_password"
          type="password"
          autoComplete="new-password"
          placeholder="Repeat new password"
          required
        />
      </Field>
      <Button type="submit" disabled={pending} variant="primary" className="w-full min-h-11 py-2.5">
        {pending ? "Updating…" : "Update password"}
      </Button>
    </form>
  );
}
