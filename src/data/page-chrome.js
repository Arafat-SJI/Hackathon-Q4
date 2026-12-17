// Header ("top bar") content for each signed-in route.
//
// In the Stitch designs every signed-in page has its own sticky top bar:
// the dashboard shows global search + notifications, other pages show a
// title, a back arrow, breadcrumbs, badges or page actions. The shell renders
// ONE <AppTopBar /> from `(app)/layout.js`; it looks up what to show here, so
// pages never repeat the shell.

// Sample ids used by the dynamic detail routes.
export const sampleIds = {
  noteA: "session-a",
  noteB: "handoff-dec-15",
  memory: "penicillin-allergy",
  chat: "session-b",
};

// Server-provided lookup (see ShellUser): patients keyed by UUID and by sample slug.
const NO_DATA = { patients: {}, nextPatientCode: "P-0001", notes: {}, memory: {}, chats: {}, userName: "" };
const slugOf = (data, id) => data.patients[id]?.sampleKey ?? id;

const patientSub = (p) =>
  `${p.code}${p.allergies.length ? ` · Allergy: ${p.allergies.join(", ")}` : ""}`;

const MATCHERS = [
  [/^\/dashboard$/, () => ({ kind: "global" })],

  [
    /^\/patients$/,
    () => ({
      kind: "title",
      title: "Patients",
      titleStyle: "headline-lg",
      actions: [{ label: "Add patient", icon: "user-plus", href: "/patients/new", variant: "primary" }],
    }),
  ],

  [
    /^\/patients\/new$/,
    (_m, data) => ({
      kind: "title",
      wide: true,
      back: { href: "/patients", label: "Back to patients" },
      title: "Add patient",
      titleStyle: "headline-md",
      meta: `Auto ID: ${data.nextPatientCode}`,
    }),
  ],

  [
    /^\/patients\/([^/]+)$/,
    (m, data) => {
      const p = data.patients[m[1]];
      return {
        kind: "breadcrumb",
        crumbs: [{ label: "Patients", href: "/patients" }, { label: p?.name ?? "Patient" }],
        user: true,
      };
    },
  ],

  [
    /^\/patients\/([^/]+)\/edit$/,
    (m, data) => {
      const p = data.patients[m[1]];
      return {
        kind: "title",
        wide: true,
        back: { href: `/patients/${m[1]}`, label: "Back to patient" },
        title: `Edit patient · ${p?.name ?? "Patient"}`,
        titleStyle: "headline-md",
        meta: p?.code,
      };
    },
  ],

  [
    /^\/patients\/([^/]+)\/notes$/,
    (m, data) => {
      const p = data.patients[m[1]];
      return {
        kind: "title",
        wide: true,
        patient: p,
        title: `${p?.name} · Visit Notes`,
        titleStyle: "title-md",
        subtitle: p && patientSub(p),
        subtitleStyle: "mono",
        actions: [{ label: "Add visit note", icon: "file-plus", href: `/patients/${m[1]}/notes/new`, variant: "primary" }],
      };
    },
  ],

  [
    /^\/patients\/([^/]+)\/notes\/new$/,
    (m, data, search) => {
      const p = data.patients[m[1]];
      const editing = data.notes?.[search?.get("edit")];
      return {
        kind: "title",
        wide: true,
        back: editing
          ? { href: `/patients/${m[1]}/notes/${editing.id}`, label: "Back to note" }
          : { href: `/patients/${m[1]}/notes`, label: "Back to visit notes" },
        title: editing ? "Edit visit note" : "Add visit note",
        titleStyle: "headline-md",
        subtitle: `${p?.name} (${p?.code}) · Author: ${data.userName || "You"}`,
        subtitleStyle: "caption",
      };
    },
  ],

  [
    /^\/patients\/([^/]+)\/notes\/([^/]+)\/review$/,
    (m, data) => {
      const p = data.patients[m[1]];
      return {
        kind: "title",
        wide: true,
        wrap: true,
        title: `Review extracted facts · ${p?.name}`,
        titleStyle: "title-lg",
        subtitle: "Human review before AI-extracted facts become active memory",
        subtitleStyle: "caption",
        actions:
          data.notes?.[m[2]]?.status === "pending_review"
            ? [
                {
                  label: "Approve all high confidence",
                  variant: "outline-sm",
                  type: "submit",
                  form: "note-review-form",
                  name: "intent",
                  value: "approve-high",
                },
              ]
            : undefined,
      };
    },
  ],

  [
    /^\/patients\/([^/]+)\/notes\/([^/]+)$/,
    (m, data) => {
      const note = data.notes?.[m[2]];
      const editable = note && ["draft", "failed", "pending_review", "rejected"].includes(note.status);
      return {
        kind: "title",
        wide: true,
        wrap: true,
        back: { href: `/patients/${m[1]}/notes`, label: "Back to notes" },
        title: note?.title ?? "Visit note",
        titleStyle: "title-lg",
        subtitle: note?.headerMeta,
        subtitleStyle: "caption",
        actions: [
          editable && { label: "Edit note", variant: "outline-sm", href: `/patients/${m[1]}/notes/new?edit=${m[2]}` },
          ["pending_review", "approved", "rejected"].includes(note?.status) && {
            label: note.status === "pending_review" ? "Review extracted facts" : "View review",
            href: `/patients/${m[1]}/notes/${m[2]}/review`,
            variant: "primary-sm",
          },
        ].filter(Boolean),
      };
    },
  ],

  [
    /^\/patients\/([^/]+)\/memory$/,
    (m, data) => {
      const p = data.patients[m[1]];
      return {
        kind: "breadcrumb",
        crumbs: [
          { label: "Patients", href: "/patients" },
          { label: p?.name ?? "Patient", href: `/patients/${m[1]}` },
          { label: "Memory" },
        ],
        actions: p?.archived
          ? undefined
          : [{ label: "Add memory manually", icon: "plus", href: `/patients/${m[1]}/memory?add=1`, variant: "primary-sm" }],
      };
    },
  ],

  [
    /^\/patients\/([^/]+)\/memory\/([^/]+)$/,
    (m, data) => {
      const item = data.memory?.[m[2]];
      const base = `/patients/${m[1]}/memory/${m[2]}`;
      return {
        kind: "title",
        wide: true,
        wrap: true,
        back: { href: `/patients/${m[1]}/memory`, label: "Back to Memory Panel" },
        badges: item
          ? [
              { label: item.category, tone: item.tone },
              { label: item.status, tone: item.statusTone },
            ]
          : [],
        title: item?.title ?? "Memory item",
        titleStyle: "title-lg",
        actions:
          item?.statusKey === "forgotten"
            ? [{ label: "Restore item", variant: "outline-sm", href: `${base}?mode=restore` }]
            : item?.statusKey === "active"
              ? [
                  { label: "Edit", variant: "outline-sm", href: `${base}?mode=edit` },
                  { label: "Forget item", variant: "danger-sm", href: `${base}?mode=forget` },
                ]
              : item
                ? [{ label: "Forget item", variant: "danger-sm", href: `${base}?mode=forget` }]
                : undefined,
      };
    },
  ],

  [
    /^\/patients\/([^/]+)\/timeline$/,
    (m, data, search) => {
      const p = data.patients[m[1]];
      return {
        kind: "title",
        wide: true,
        patient: p,
        title: `${p?.name} · Decision Timeline`,
        titleStyle: "title-md",
        subtitle: p && patientSub(p),
        subtitleStyle: "mono",
        checkbox: {
          label: "Show memory changes",
          checked: search?.get("changes") !== "0",
          href: (checked) => `/patients/${m[1]}/timeline${checked ? "" : "?changes=0"}`,
        },
      };
    },
  ],

  // The Copilot workspace draws its own header inside the page.
  [/^\/patients\/([^/]+)\/chat$/, () => ({ kind: "none" })],

  [
    /^\/patients\/([^/]+)\/chat\/([^/]+)$/,
    (m, data) => {
      const session = data.chats?.[m[2]];
      return {
        kind: "title",
        wide: true,
        wrap: true,
        back: { href: `/patients/${m[1]}/chat`, label: "Back to Copilot" },
        title: session?.title ?? "Copilot session",
        titleStyle: "title-lg",
        subtitle: session?.meta,
        subtitleStyle: "caption",
        actions: !session
          ? undefined
          : session.ended
            ? [{ label: "Start new session", href: `/patients/${m[1]}/chat?new=1`, variant: "primary-sm" }]
            : [
                { label: "End session", variant: "outline-sm", type: "submit", form: "end-session-form" },
                { label: "Continue session", href: `/patients/${m[1]}/chat?session=${m[2]}`, variant: "primary-sm" },
              ],
      };
    },
  ],

  [
    /^\/patients\/([^/]+)\/follow-ups$/,
    (m, data) => {
      const p = data.patients[m[1]];
      return {
        kind: "title",
        wide: true,
        patient: p,
        title: `${p?.name} · Follow-ups`,
        titleStyle: "title-md",
        subtitle: p && patientSub(p),
        subtitleStyle: "mono",
        actions: p?.archived
          ? undefined
          : [{ label: "Add follow-up", icon: "plus", href: `/patients/${m[1]}/follow-ups?add=1`, variant: "primary" }],
      };
    },
  ],

  [
    /^\/follow-ups$/,
    (_m, _data, search) => {
      const week = search?.get("range") === "week";
      return {
        kind: "title",
        title: "Follow-ups",
        titleStyle: "headline-lg",
        toggles: [
          { label: "List view", active: !week, href: "/follow-ups" },
          { label: "Week view", active: week, href: "/follow-ups?range=week" },
        ],
      };
    },
  ],

  [/^\/search$/, () => ({ kind: "search" })],

  [
    /^\/audit$/,
    (_m, _data, search) => {
      const params = new URLSearchParams(search?.toString() ?? "");
      params.delete("page");
      params.set("format", "csv");
      return {
        kind: "title",
        wrap: true,
        title: "Audit log",
        titleStyle: "headline-lg",
        subtitle: "Every change to patient memory is recorded.",
        subtitleStyle: "caption",
        actions: [{ label: "Export CSV", icon: "download", variant: "outline", href: `/api/audit?${params}`, download: true }],
      };
    },
  ],

  [
    /^\/demo$/,
    () => ({
      kind: "title",
      wide: true,
      tile: "brain-circuit",
      title: "Guided Demo Walkthrough",
      titleStyle: "title-md",
      subtitle: "Context Engineering & Persistent Memory Proof",
      subtitleStyle: "caption",
      actions: [{ label: "Reset demo data", variant: "outline-sm", type: "submit", form: "demo-reset-form" }],
    }),
  ],

  [
    /^\/architecture$/,
    () => ({
      kind: "title",
      wide: true,
      tile: "network",
      title: "Architecture overview",
      titleStyle: "title-lg",
      subtitle: "Memory-first Context Engineering pipeline",
      subtitleStyle: "caption",
      actions: [{ label: "Back to Dashboard", href: "/dashboard", variant: "outline-sm" }],
    }),
  ],

  [
    /^\/settings\/profile$/,
    () => ({
      kind: "title",
      wide: true,
      title: "Settings",
      titleStyle: "headline-md",
      actions: [{ label: "Save changes", variant: "primary-md", type: "submit", form: "profile-settings-form" }],
    }),
  ],

  [
    /^\/settings\/clinic$/,
    () => ({
      kind: "title",
      wide: true,
      title: "Clinic & Account Settings",
      titleStyle: "headline-md",
      actions: [{ label: "Invite staff", variant: "primary-md" }],
    }),
  ],
];

/** `search` (optional) is the URLSearchParams of the current URL. */
export function getPageChrome(pathname, data = NO_DATA, search = null) {
  const path = pathname.replace(/\/+$/, "") || "/";
  for (const [pattern, build] of MATCHERS) {
    const match = path.match(pattern);
    if (match) return build(match, data, search);
  }
  return { kind: "none" };
}
