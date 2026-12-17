"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import FormAlert from "@/components/auth/FormAlert";
import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import DataTable from "@/components/ui/DataTable";
import { Field, Select, TextInput } from "@/components/ui/Field";
import Icon from "@/components/ui/Icon";
import { settingsNav } from "@/data/global";
import { requestJson } from "@/lib/client/api";
import { initialsOf } from "@/lib/db/format";
import { createClient } from "@/lib/supabase/client";

const CARD = "bg-light-surface border border-light-outline rounded-lg p-gutter-lg shadow-sm";

const LANDING_OPTIONS = [
  { value: "/dashboard", label: "Dashboard (/dashboard)" },
  { value: "/patients", label: "Patients (/patients)" },
  { value: "/follow-ups", label: "Follow-ups (/follow-ups)" },
];

const TIMEZONE_OPTIONS = [
  { value: "Asia/Dhaka", label: "Asia/Dhaka (UTC+06:00)" },
  { value: "UTC", label: "UTC (UTC+00:00)" },
  { value: "America/New_York", label: "America/New_York (UTC-05:00)" },
];

function Toggle({ label, ...props }) {
  return (
    <label className="flex items-center justify-between text-body-md gap-gutter-sm">
      <span>{label}</span>
      <input type="checkbox" className="rounded text-primary shrink-0" {...props} />
    </label>
  );
}

/** Profile settings (Stitch screen 27). Saves through PATCH /api/settings/profile. */
export function ProfileSettings({ profile }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  async function onSubmit(event) {
    event.preventDefault();
    setError("");
    setSaved("");
    const form = new FormData(event.currentTarget);
    const body = {
      full_name: String(form.get("full_name") ?? "").trim(),
      title: String(form.get("title") ?? "").trim(),
      phone: String(form.get("phone") ?? "").trim(),
      preferences: {
        landing_page: String(form.get("landing_page") ?? "/dashboard"),
        notify_review: form.get("notify_review") === "on",
        notify_follow_ups: form.get("notify_follow_ups") === "on",
        notify_conflicts: form.get("notify_conflicts") === "on",
      },
    };

    setFieldErrors({});
    setPending(true);
    const result = await requestJson("/api/settings/profile", { method: "PATCH", body });
    setPending(false);
    if (!result.ok) {
      setFieldErrors(result.error.fields);
      setError(result.error.message);
      return;
    }
    setSaved("Profile saved.");
    router.refresh();
  }

  const prefs = profile.preferences;

  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl max-w-5xl w-full mx-auto grid grid-cols-1 md:grid-cols-12 gap-gutter-lg">
      <nav aria-label="Settings sections" className="md:col-span-3 flex md:flex-col gap-1 overflow-x-auto">
        {settingsNav.map((item, i) => (
          <Link
            key={item.label}
            href={item.href}
            aria-current={i === 0 ? "page" : undefined}
            className={`px-3.5 py-2.5 rounded text-label-lg whitespace-nowrap ${
              i === 0
                ? "bg-primary-light text-on-primary-light"
                : "text-light-on-surface-subtle hover:bg-light-surface-subtle"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      <section className={`md:col-span-9 ${CARD} flex flex-col gap-gutter-lg`}>
        <form id="profile-settings-form" onSubmit={onSubmit} noValidate className="flex flex-col gap-gutter-lg">
          <FormAlert>{error}</FormAlert>
          <FormAlert tone="success" icon="check-circle-2">
            {saved}
          </FormAlert>

          <div className="flex items-center gap-gutter-md">
            <Avatar
              person={{ name: profile.name, avatar: profile.avatar, initials: initialsOf(profile.name) }}
              size="lg"
              className="w-16! h-16!"
            />
            <div>
              <h2 className="font-title text-title-md text-light-on-surface">{profile.name}</h2>
              <Badge tone="primary">{profile.roleLabel}</Badge>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <Field label="Full name" error={fieldErrors.full_name}>
              <TextInput name="full_name" type="text" defaultValue={profile.name} required />
            </Field>
            <Field label="Email" hint="Your sign-in email. It cannot be changed here.">
              <TextInput type="email" value={profile.email} readOnly />
            </Field>
            <Field label="Specialty / Department" error={fieldErrors.title}>
              <TextInput name="title" type="text" defaultValue={profile.title} />
            </Field>
            <Field label="Phone" error={fieldErrors.phone}>
              <TextInput name="phone" type="tel" defaultValue={profile.phone} />
            </Field>
          </div>

          <div className="flex flex-col gap-gutter-sm pt-gutter-md border-t border-light-outline">
            <h3 className="font-title text-title-md text-light-on-surface">Preferences &amp; notifications</h3>
            <Field label="Default landing page" className="mb-2" error={fieldErrors.preferences}>
              <Select
                name="landing_page"
                className="sm:max-w-xs"
                defaultValue={prefs.landing_page}
                options={LANDING_OPTIONS}
              />
            </Field>
            <Toggle name="notify_review" label="Items needing review" defaultChecked={prefs.notify_review} />
            <Toggle name="notify_follow_ups" label="Follow-ups due" defaultChecked={prefs.notify_follow_ups} />
            <Toggle name="notify_conflicts" label="Memory conflicts" defaultChecked={prefs.notify_conflicts} />
          </div>
        </form>

        <PasswordForm email={profile.email} />
      </section>
    </main>
  );
}

/** Change password through Supabase Auth, after re-checking the current password. */
function PasswordForm({ email }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  async function onSubmit(event) {
    event.preventDefault();
    const formEl = event.currentTarget;
    setError("");
    setDone("");
    const form = new FormData(formEl);
    const current = String(form.get("current") ?? "");
    const next = String(form.get("next") ?? "");
    const confirm = String(form.get("confirm") ?? "");

    if (!current) return setError("Enter your current password.");
    if (next.length < 8) return setError("The new password must be at least 8 characters.");
    if (next !== confirm) return setError("The new passwords do not match.");
    if (next === current) return setError("Choose a password that is different from the current one.");

    setPending(true);
    const supabase = createClient();
    const check = await supabase.auth.signInWithPassword({ email, password: current });
    if (check.error) {
      setPending(false);
      return setError("Your current password is incorrect.");
    }
    const update = await supabase.auth.updateUser({ password: next });
    setPending(false);
    if (update.error) return setError("Could not update the password. Please try again.");
    formEl.reset();
    setDone("Password updated.");
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-gutter-md pt-gutter-md border-t border-light-outline">
      <h3 className="font-title text-title-md text-light-on-surface">Change password</h3>
      <FormAlert>{error}</FormAlert>
      <FormAlert tone="success" icon="check-circle-2">
        {done}
      </FormAlert>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
        <Field label="Current password">
          <TextInput name="current" type="password" placeholder="••••••••" autoComplete="current-password" />
        </Field>
        <Field label="New password">
          <TextInput name="next" type="password" placeholder="At least 8 chars" autoComplete="new-password" />
        </Field>
        <Field label="Confirm password">
          <TextInput name="confirm" type="password" placeholder="Repeat password" autoComplete="new-password" />
        </Field>
      </div>
      <div>
        <Button type="submit" variant="outline-sm" disabled={pending}>
          {pending ? "Updating…" : "Update password"}
        </Button>
      </div>
    </form>
  );
}

const staffColumns = [
  { key: "name", label: "Name", className: "font-medium" },
  { key: "email", label: "Email", className: "text-light-on-surface-subtle" },
  { key: "role", label: "Role" },
  {
    key: "status",
    label: "Status",
    cell: (s) => (
      <Badge tone={s.status === "Active" ? "success" : "neutral"} size="sm">
        {s.status}
      </Badge>
    ),
  },
];

/** Clinic and staff settings (Stitch screen 28). Saves through PATCH /api/settings/clinic (admin only). */
export function ClinicSettings({ clinic, staff, canEdit }) {
  const router = useRouter();
  const [name, setName] = useState(clinic.name);
  const [timezone, setTimezone] = useState(clinic.timezone);
  const [address, setAddress] = useState(clinic.address);
  const [rules, setRules] = useState({
    require_review: clinic.settings.require_review,
    auto_flag_conflicts: clinic.settings.auto_flag_conflicts,
    show_allergy_banner: clinic.settings.show_allergy_banner,
  });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const tzOptions = TIMEZONE_OPTIONS.some((o) => o.value === timezone)
    ? TIMEZONE_OPTIONS
    : [...TIMEZONE_OPTIONS, { value: timezone, label: timezone }];

  async function save(event) {
    event.preventDefault();
    setError("");
    setSaved("");
    setFieldErrors({});
    setPending(true);
    const result = await requestJson("/api/settings/clinic", {
      method: "PATCH",
      body: { name: name.trim(), timezone, address: address.trim(), settings: rules },
    });
    setPending(false);
    if (!result.ok) {
      setFieldErrors(result.error.fields);
      setError(result.error.message);
      return;
    }
    setSaved("Clinic settings saved.");
    router.refresh();
  }

  const toggle = (key) => (event) => setRules((r) => ({ ...r, [key]: event.target.checked }));
  const lock = canEdit ? {} : { disabled: true };

  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl max-w-5xl w-full mx-auto">
      <form onSubmit={save} noValidate className="flex flex-col gap-gutter-lg">
        {canEdit ? null : (
          <FormAlert tone="success" icon="shield-check">
            Only a Clinic Admin can change these settings. You can view them here.
          </FormAlert>
        )}
        <FormAlert>{error}</FormAlert>
        <FormAlert tone="success" icon="check-circle-2">
          {saved}
        </FormAlert>

        <section className={`${CARD} flex flex-col gap-gutter-md`}>
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-lg text-light-on-surface">Clinic details</h2>
            <div className="flex items-center gap-gutter-sm">
              <span className="w-10 h-10 rounded bg-gradient-to-br from-primary via-cyan-accent to-accent text-on-primary flex items-center justify-center">
                <Icon name="building-2" className="w-5 h-5" />
              </span>
              <button
                type="button"
                className="px-3 py-1.5 rounded border border-light-outline-strong text-label-sm text-light-on-surface"
              >
                Change logo
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <Field label="Clinic name" error={fieldErrors.name}>
              <TextInput type="text" value={name} onChange={(e) => setName(e.target.value)} required {...lock} />
            </Field>
            <Field label="Time zone" error={fieldErrors.timezone}>
              <Select value={timezone} onChange={(e) => setTimezone(e.target.value)} options={tzOptions} {...lock} />
            </Field>
            <Field label="Address" className="sm:col-span-2" error={fieldErrors.address}>
              <TextInput type="text" value={address} onChange={(e) => setAddress(e.target.value)} {...lock} />
            </Field>
          </div>
        </section>

        <section className={`${CARD} flex flex-col gap-gutter-sm`}>
          <h2 className="font-title text-title-lg text-light-on-surface">Memory rules</h2>
          <label className="flex items-center justify-between gap-gutter-sm py-2 text-body-md">
            <span>Require review before extracted facts become active</span>
            <input
              type="checkbox"
              checked={rules.require_review}
              onChange={toggle("require_review")}
              className="rounded text-primary shrink-0"
              {...lock}
            />
          </label>
          <label className="flex items-center justify-between gap-gutter-sm py-2 text-body-md">
            <span>Auto-flag conflicts with existing memory</span>
            <input
              type="checkbox"
              checked={rules.auto_flag_conflicts}
              onChange={toggle("auto_flag_conflicts")}
              className="rounded text-primary shrink-0"
              {...lock}
            />
          </label>
          <label className="flex items-center justify-between gap-gutter-sm py-2 text-body-md">
            <span>Show the allergy banner on patient pages</span>
            <input
              type="checkbox"
              checked={rules.show_allergy_banner}
              onChange={toggle("show_allergy_banner")}
              className="rounded text-primary shrink-0"
              {...lock}
            />
          </label>
          <label className="flex items-center justify-between gap-gutter-sm py-2 text-body-md opacity-75">
            <span>Citation required on every AI answer (locked)</span>
            <input type="checkbox" checked readOnly disabled className="rounded text-primary shrink-0" />
          </label>
          {canEdit ? (
            <div className="flex justify-end pt-gutter-sm border-t border-light-outline">
              <Button type="submit" variant="primary-lg" disabled={pending}>
                {pending ? "Saving…" : "Save clinic settings"}
              </Button>
            </div>
          ) : null}
        </section>
      </form>

      <section className={`${CARD} flex flex-col gap-gutter-md mt-gutter-lg`}>
        <h2 className="font-title text-title-lg text-light-on-surface">Staff list</h2>
        <DataTable columns={staffColumns} rows={staff} caption="Clinic staff" />
      </section>

      <section
        id="account"
        className={`${CARD} flex flex-wrap items-center justify-between gap-gutter-md scroll-mt-24 mt-gutter-lg`}
      >
        <div>
          <h2 className="font-title text-title-md text-light-on-surface">Demo &amp; data management</h2>
          <p className="text-caption text-light-on-surface-subtle">
            Load or reset sample patients, or export clinic data.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="px-3.5 py-2 min-h-10 rounded bg-primary-light text-on-primary-light text-label-md"
          >
            Load sample demo data
          </button>
          <Button variant="outline-sm">Export my data</Button>
          <Button variant="outline-sm">Reset demo data</Button>
          <Button variant="danger-sm">Delete account</Button>
        </div>
      </section>
    </main>
  );
}
