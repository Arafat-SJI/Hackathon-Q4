"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import { Checkbox, Field, TextInput, inputClass } from "@/components/ui/Field";
import FormAlert from "@/components/auth/FormAlert";
import { createClient } from "@/lib/supabase/client";
import { safeNextPath } from "@/lib/auth/next-path";

const NOTICES = {
  callback: "That confirmation link is invalid or has expired. Sign in, or request a new link.",
};

const noopSubscribe = () => () => {};

// Reads a query param on the client only (empty during SSR, so hydration matches).
function useQueryParam(name) {
  return useSyncExternalStore(
    noopSubscribe,
    () => new URLSearchParams(window.location.search).get(name) ?? "",
    () => "",
  );
}

export default function LoginForm({ demoAccounts = [] }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showRoles, setShowRoles] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const notice = NOTICES[useQueryParam("error")] ?? "";

  useEffect(() => {
    if (!showRoles) return;
    function onKeyDown(event) {
      if (event.key === "Escape") setShowRoles(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showRoles]);

  function selectAccount(account) {
    setEmail(account.email);
    setPassword(account.password);
    setError("");
    setShowRoles(false);
  }

  async function onSubmit(event) {
    event.preventDefault();
    setError("");
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError("Enter your work email and password.");
      return;
    }

    setPending(true);
    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({ email: trimmedEmail, password });
    if (signInError) {
      setPending(false);
      setError(
        signInError.code === "email_not_confirmed"
          ? "Confirm your email first. Check your inbox for the confirmation link."
          : "Incorrect email or password.",
      );
      return;
    }

    // Onboarding / role checks happen in server layouts (requireProfile).
    const next = new URLSearchParams(window.location.search).get("next");
    router.replace(safeNextPath(next));
    router.refresh();
  }

  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-headline text-headline-lg text-light-on-surface">Sign in</h2>
          <p className="text-body-md text-light-on-surface-subtle mt-1">Welcome back to your clinic workspace.</p>
        </div>
        {demoAccounts.length > 0 && (
          <button
            type="button"
            title="Demo role accounts"
            aria-label="Demo role accounts"
            aria-expanded={showRoles}
            onClick={() => setShowRoles((value) => !value)}
            className={`w-9 h-9 shrink-0 rounded-md border flex items-center justify-center transition-colors ${
              showRoles
                ? "border-primary bg-primary/10 text-primary"
                : "border-light-outline bg-light-surface text-light-on-surface-subtle hover:text-primary hover:border-primary/40"
            }`}
          >
            <Icon name="key-round" className="w-4 h-4" />
          </button>
        )}
      </div>

      {showRoles && demoAccounts.length > 0 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="demo-roles-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-gutter-md"
          onClick={() => setShowRoles(false)}
        >
          <div
            className="w-full max-w-md rounded-lg border border-light-outline bg-light-surface p-gutter-lg shadow-lg flex flex-col gap-gutter-md"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="demo-roles-title" className="font-headline text-headline-sm text-light-on-surface">
                  Demo role accounts
                </h3>
                <p className="text-caption text-light-on-surface-subtle mt-0.5">
                  Select a role to fill its email and password.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setShowRoles(false)}
                className="w-8 h-8 rounded-md text-light-on-surface-subtle hover:text-light-on-surface hover:bg-light-outline/30 flex items-center justify-center text-lg leading-none"
              >
                ×
              </button>
            </div>
            <div className="flex flex-col gap-2">
              {demoAccounts.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  onClick={() => selectAccount(account)}
                  className="w-full text-left rounded-md border border-light-outline/80 hover:border-primary/50 hover:bg-primary/5 px-3 py-2.5 transition-colors flex flex-col gap-0.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-label-md font-medium text-light-on-surface">{account.name}</span>
                    <span className="text-caption font-medium text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                      {account.role}
                    </span>
                  </div>
                  <span className="font-mono text-caption text-light-on-surface-subtle break-all">
                    {account.email} · {account.password}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <form className="flex flex-col gap-gutter-md" onSubmit={onSubmit} noValidate>
        <FormAlert>{error || notice}</FormAlert>
        <Field label="Work email">
          <TextInput
            name="email"
            type="email"
            autoComplete="email"
            placeholder="doctor@clinic.org"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </Field>
        <Field label="Password">
          <div className="relative flex items-center">
            <input
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              className={`${inputClass} pl-3 pr-10`}
            />
            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((value) => !value)}
              className="absolute right-2.5 text-light-on-surface-subtle hover:text-light-on-surface"
            >
              <Icon name={showPassword ? "eye-off" : "eye"} className="w-4 h-4" />
            </button>
          </div>
        </Field>
        <div className="flex items-center justify-between text-label-md">
          <Checkbox label="Remember me" defaultChecked className="items-center gap-2" />
          <Link href="/forgot-password" className="text-primary hover:underline">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" disabled={pending} variant="primary" className="w-full min-h-11 py-2.5">
          {pending ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </>
  );
}
