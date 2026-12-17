"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import { Checkbox, Field, Select, TextInput } from "@/components/ui/Field";
import FormAlert from "@/components/auth/FormAlert";
import { createClient } from "@/lib/supabase/client";

export default function SignupForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const fullName = String(form.get("full_name") ?? "").trim();
    const role = String(form.get("role") ?? "Doctor");
    const email = String(form.get("email") ?? "").trim();
    const clinicName = String(form.get("clinic_name") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const confirm = String(form.get("confirm_password") ?? "");

    if (fullName.length < 2) return setError("Enter your full name.");
    if (!email) return setError("Enter your work email.");
    if (clinicName.length < 2) return setError("Enter your clinic name.");
    if (password.length < 8) return setError("Use at least 8 characters for your password.");
    if (password !== confirm) return setError("Passwords do not match.");
    if (!form.get("acknowledged")) {
      return setError("Please confirm you understand this is a decision-support tool.");
    }

    setPending(true);
    const supabase = createClient();
    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName, role, clinic_name: clinicName },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
      },
    });

    if (signUpError) {
      setPending(false);
      setError(
        signUpError.code === "over_email_send_rate_limit"
          ? "Too many emails were sent. Please wait a little and try again."
          : signUpError.message || "Could not create your account.",
      );
      return;
    }

    // Already registered accounts come back without identities.
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      setPending(false);
      setError("An account with this email already exists. Try signing in.");
      return;
    }

    if (data.session) {
      router.replace("/onboarding");
      router.refresh();
      return;
    }

    // Email confirmation is enabled: wait for the link.
    setPending(false);
    setSentTo(email);
  }

  if (sentTo) {
    return (
      <div className="flex flex-col gap-gutter-md">
        <FormAlert tone="success">
          Check {sentTo} for a confirmation link. After confirming, you will continue to onboarding.
        </FormAlert>
      </div>
    );
  }

  return (
    <form className="flex flex-col gap-gutter-md" onSubmit={onSubmit} noValidate>
      <FormAlert>{error}</FormAlert>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
        <Field label="Full name">
          <TextInput name="full_name" type="text" autoComplete="name" placeholder="Dr. Karim Ahmed" required />
        </Field>
        <Field label="Role">
          <Select name="role" options={["Doctor", "Nurse", "Clinic Admin"]} />
        </Field>
      </div>
      <Field label="Work email">
        <TextInput name="email" type="email" autoComplete="email" placeholder="karim@clinic.org" required />
      </Field>
      <Field label="Clinic name">
        <TextInput name="clinic_name" type="text" placeholder="Dhanmondi Community Clinic" required />
      </Field>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
        <Field label="Password">
          <TextInput
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            required
          />
        </Field>
        <Field label="Confirm password">
          <TextInput
            name="confirm_password"
            type="password"
            autoComplete="new-password"
            placeholder="Repeat password"
            required
          />
        </Field>
      </div>
      <Checkbox name="acknowledged" defaultChecked className="gap-2.5 cursor-pointer">
        I understand this is a decision-support tool, not a diagnostic system.
      </Checkbox>
      <Button type="submit" disabled={pending} variant="primary" className="w-full min-h-11 py-2.5">
        {pending ? "Creating account…" : "Create account"}
      </Button>
    </form>
  );
}
