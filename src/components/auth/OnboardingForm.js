"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import FormAlert from "@/components/auth/FormAlert";

const steps = [
  { label: "1. Your profile", done: true },
  { label: "2. Your clinic", done: true },
  { label: "3. Memory rules", done: false },
];

const preferences = [
  {
    key: "require_review",
    title: "Require review before extracted facts become active memory",
    hint: "Recommended: staff verify AI-extracted facts before Copilot cites them.",
    locked: false,
  },
  {
    key: "show_allergy_banner",
    title: "Show allergy banner on every patient page",
    hint: "Keeps verified drug allergies pinned above tabs and Copilot chat.",
    locked: false,
  },
  {
    key: "include_forgotten_in_audit",
    title: "Include forgotten items in audit log",
    hint: "Always enabled for clinical accountability and traceability.",
    locked: true,
  },
];

const SAMPLE_BUTTON =
  "px-3.5 py-2 min-h-10 rounded border text-label-md shrink-0";

export default function OnboardingForm({ fullName, role, clinicName, sampleList }) {
  const router = useRouter();
  const [loadSamples, setLoadSamples] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function goBack() {
    setPending(true);
    await fetch("/auth/signout", { method: "POST", redirect: "manual" }).catch(() => null);
    router.replace("/login");
    router.refresh();
  }

  async function onSubmit(event) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    setPending(true);

    try {
      const response = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          role,
          clinic_name: clinicName,
          settings: {
            require_review: form.get("require_review") === "on",
            show_allergy_banner: form.get("show_allergy_banner") === "on",
            include_forgotten_in_audit: true,
          },
          load_samples: loadSamples,
        }),
      });
      const json = await response.json().catch(() => null);
      if (!response.ok) {
        setError(json?.error?.message ?? "Could not finish setup. Please try again.");
        setPending(false);
        return;
      }
      router.replace(json?.redirect ?? "/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setPending(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-gutter-md lg:p-gutter-xl">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-2xl bg-light-surface border border-light-outline rounded-lg p-gutter-lg lg:p-gutter-xl shadow-sm flex flex-col gap-gutter-lg"
      >
        <div className="flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <span className="w-9 h-9 shrink-0 rounded bg-gradient-to-br from-primary via-cyan-accent to-accent text-on-primary flex items-center justify-center">
              <Icon name="brain-circuit" className="w-5 h-5" />
            </span>
            <span className="font-title text-title-md text-light-on-surface">Welcome to Clinic Decision Memory</span>
          </div>
          <span className="text-label-sm text-light-on-surface-subtle whitespace-nowrap">Step 3 of 3</span>
        </div>

        <div className="grid grid-cols-3 gap-gutter-sm">
          {steps.map((step) =>
            step.done ? (
              <div key={step.label} className="p-3 rounded-md bg-success-container text-on-success-container flex items-center gap-2">
                <Icon name="check-circle-2" className="w-4 h-4 shrink-0" />
                <span className="text-label-sm">{step.label}</span>
              </div>
            ) : (
              <div key={step.label} className="p-3 rounded-md bg-primary text-on-primary flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-light-surface text-primary text-label-sm flex items-center justify-center shrink-0">
                  3
                </span>
                <span className="text-label-sm">{step.label.slice(3)}</span>
              </div>
            ),
          )}
        </div>

        <div className="flex flex-col gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-md text-light-on-surface">Memory preferences</h1>
            <p className="text-body-md text-light-on-surface-subtle">
              Configure how extracted facts are verified and displayed across patient charts.
            </p>
          </div>
          <FormAlert>{error}</FormAlert>
          <div className="flex flex-col gap-gutter-sm">
            {preferences.map((pref) => (
              <label
                key={pref.key}
                className={`p-gutter-md rounded-md border border-light-outline ${
                  pref.locked ? "bg-light-surface-subtle" : "bg-light-background cursor-pointer"
                } flex items-center justify-between gap-gutter-md`}
              >
                <div>
                  <p className="text-label-lg text-light-on-surface">{pref.title}</p>
                  <p className="text-caption text-light-on-surface-subtle">{pref.hint}</p>
                </div>
                <input
                  type="checkbox"
                  name={pref.key}
                  defaultChecked
                  disabled={pref.locked}
                  className="rounded text-primary focus:ring-primary shrink-0"
                />
              </label>
            ))}
          </div>
          <div className="p-gutter-md rounded-md bg-ai-surface border border-ai-border flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
            <div>
              <p className="text-label-lg text-on-ai-surface">Start with realistic sample patients?</p>
              <p className="text-caption text-on-ai-surface/80">Loads {sampleList}.</p>
            </div>
            <button
              type="button"
              aria-pressed={loadSamples}
              onClick={() => setLoadSamples((value) => !value)}
              className={
                loadSamples
                  ? `${SAMPLE_BUTTON} bg-primary border-primary text-on-primary`
                  : `${SAMPLE_BUTTON} bg-light-surface border-ai-border text-accent`
              }
            >
              {loadSamples ? "Sample patients will load" : "Load sample demo patients"}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between pt-gutter-sm border-t border-light-outline">
          {/* The account already exists, so "Back" returns to sign in via a real sign-out. */}
          <Button variant="outline-md" disabled={pending} onClick={goBack}>
            Back
          </Button>
          <Button variant="primary-lg" type="submit" disabled={pending} className="px-6">
            {pending ? "Setting up…" : "Finish & open Dashboard"}
          </Button>
        </div>
      </form>
    </div>
  );
}
