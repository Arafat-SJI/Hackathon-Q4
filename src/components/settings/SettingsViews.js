import Link from "next/link";
import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import DataTable from "@/components/ui/DataTable";
import { Field, Select, TextInput } from "@/components/ui/Field";
import Icon from "@/components/ui/Icon";
import { currentUser } from "@/data/navigation";
import { settingsNav, staff } from "@/data/global";

const CARD = "bg-light-surface border border-light-outline rounded-lg p-gutter-lg shadow-sm";

function Toggle({ label, ...props }) {
  return (
    <label className="flex items-center justify-between text-body-md gap-gutter-sm">
      <span>{label}</span>
      <input type="checkbox" className="rounded text-primary shrink-0" {...props} />
    </label>
  );
}

/** Profile settings (Stitch screen 27). */
export function ProfileSettings() {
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
        <div className="flex items-center gap-gutter-md">
          <Avatar person={currentUser} size="lg" className="w-16! h-16!" />
          <div>
            <h2 className="font-title text-title-md text-light-on-surface">{currentUser.name}</h2>
            <Badge tone="primary">{currentUser.role}</Badge>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <Field label="Full name">
            <TextInput type="text" defaultValue="Dr. Karim Ahmed" />
          </Field>
          <Field label="Email">
            <TextInput type="email" defaultValue="karim.ahmed@dhakaclinic.org" />
          </Field>
          <Field label="Specialty / Department">
            <TextInput type="text" defaultValue="Internal Medicine" />
          </Field>
          <Field label="Phone">
            <TextInput type="tel" defaultValue="+880 1711-009812" />
          </Field>
        </div>

        <div className="flex flex-col gap-gutter-sm pt-gutter-md border-t border-light-outline">
          <h3 className="font-title text-title-md text-light-on-surface">Preferences &amp; notifications</h3>
          <Field label="Default landing page" className="mb-2">
            <Select
              className="sm:max-w-xs"
              options={["Dashboard (/dashboard)", "Patients (/patients)", "Follow-ups (/follow-ups)"]}
            />
          </Field>
          <Toggle label="Items needing review" defaultChecked />
          <Toggle label="Follow-ups due" defaultChecked />
          <Toggle label="Memory conflicts" defaultChecked />
        </div>

        <div className="flex flex-col gap-gutter-md pt-gutter-md border-t border-light-outline">
          <h3 className="font-title text-title-md text-light-on-surface">Change password</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
            <Field label="Current password">
              <TextInput type="password" placeholder="••••••••" />
            </Field>
            <Field label="New password">
              <TextInput type="password" placeholder="At least 8 chars" />
            </Field>
            <Field label="Confirm password">
              <TextInput type="password" placeholder="Repeat password" />
            </Field>
          </div>
          <div>
            <Button variant="outline-sm">Update password</Button>
          </div>
        </div>
      </section>
    </main>
  );
}

const staffColumns = [
  { key: "name", label: "Name", className: "font-medium" },
  { key: "email", label: "Email", className: "text-light-on-surface-subtle" },
  { key: "role", label: "Role" },
  { key: "status", label: "Status", cell: (s) => <Badge tone="success" size="sm">{s.status}</Badge> },
];

/** Clinic and staff settings (Stitch screen 28). */
export function ClinicSettings() {
  return (
    <main className="flex-1 p-gutter-md lg:p-gutter-xl max-w-5xl w-full mx-auto flex flex-col gap-gutter-lg">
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
          <Field label="Clinic name">
            <TextInput type="text" defaultValue="Dhanmondi Community Clinic" />
          </Field>
          <Field label="Time zone">
            <Select options={["Asia/Dhaka (UTC+06:00)", "UTC (UTC+00:00)", "America/New_York (UTC-05:00)"]} />
          </Field>
          <Field label="Address" className="sm:col-span-2">
            <TextInput type="text" defaultValue="House 24, Road 7, Dhanmondi, Dhaka 1205" />
          </Field>
        </div>
      </section>

      <section className={`${CARD} flex flex-col gap-gutter-md`}>
        <h2 className="font-title text-title-lg text-light-on-surface">Staff list</h2>
        <DataTable columns={staffColumns} rows={staff} caption="Clinic staff" />
      </section>

      <section className={`${CARD} flex flex-col gap-gutter-sm`}>
        <h2 className="font-title text-title-lg text-light-on-surface">Memory rules</h2>
        <label className="flex items-center justify-between gap-gutter-sm py-2 text-body-md">
          <span>Require review before extracted facts become active</span>
          <input type="checkbox" defaultChecked className="rounded text-primary shrink-0" />
        </label>
        <label className="flex items-center justify-between gap-gutter-sm py-2 text-body-md">
          <span>Auto-flag conflicts with existing memory</span>
          <input type="checkbox" defaultChecked className="rounded text-primary shrink-0" />
        </label>
        <label className="flex items-center justify-between gap-gutter-sm py-2 text-body-md opacity-75">
          <span>Citation required on every AI answer (locked)</span>
          <input type="checkbox" defaultChecked disabled className="rounded text-primary shrink-0" />
        </label>
      </section>

      <section
        id="account"
        className={`${CARD} flex flex-wrap items-center justify-between gap-gutter-md scroll-mt-24`}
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
