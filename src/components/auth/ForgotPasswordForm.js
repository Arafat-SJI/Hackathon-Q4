"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import { Field, TextInput } from "@/components/ui/Field";
import FormAlert from "@/components/auth/FormAlert";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordForm() {
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    setError("");
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    if (!email) return setError("Enter your work email.");

    setPending(true);
    const supabase = createClient();
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });
    setPending(false);

    // Never reveal whether the address exists; only surface rate limiting.
    if (resetError?.code === "over_email_send_rate_limit") {
      return setError("Too many emails were sent. Please wait a little and try again.");
    }
    setDone(true);
  }

  return (
    <>
      <form className="flex flex-col gap-gutter-md" onSubmit={onSubmit} noValidate>
        <FormAlert>{error}</FormAlert>
        <Field label="Work email">
          <TextInput name="email" type="email" autoComplete="email" placeholder="doctor@clinic.org" required />
        </Field>
        <Button type="submit" disabled={pending} variant="primary" className="w-full min-h-11 py-2.5">
          {pending ? "Sending…" : "Send reset link"}
        </Button>
      </form>
      {done ? <FormAlert tone="success">Check your email for a reset link.</FormAlert> : null}
    </>
  );
}
