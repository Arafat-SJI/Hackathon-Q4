// Header ("top bar") content for each signed-in route.
//
// In the Stitch designs every signed-in page has its own sticky top bar:
// the dashboard shows global search + notifications, other pages show a
// title, a back arrow, breadcrumbs, badges or page actions. The shell renders
// ONE <AppTopBar /> from `(app)/layout.js`; it looks up what to show here, so
// pages never repeat the shell.

import { getPatient } from "@/data/patients";
import { getChatSession, getMemoryItem, getNote } from "@/data/clinical";

// Sample ids used by the dynamic detail routes.
export const sampleIds = {
  noteA: "session-a",
  noteB: "handoff-dec-15",
  memory: "penicillin-allergy",
  chat: "session-b",
};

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
    () => ({
      kind: "title",
      wide: true,
      back: { href: "/patients", label: "Back to patients" },
      title: "Add patient",
      titleStyle: "headline-md",
      meta: "Auto ID: P-0016",
    }),
  ],

  [
    /^\/patients\/([^/]+)$/,
    (m) => {
      const p = getPatient(m[1]);
      return {
        kind: "breadcrumb",
        crumbs: [{ label: "Patients", href: "/patients" }, { label: p?.name ?? "Patient" }],
        user: true,
      };
    },
  ],

  [
    /^\/patients\/([^/]+)\/edit$/,
    (m) => {
      const p = getPatient(m[1]);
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
    (m) => {
      const p = getPatient(m[1]);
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
    (m) => {
      const p = getPatient(m[1]);
      return {
        kind: "title",
        wide: true,
        back: { href: `/patients/${m[1]}/notes`, label: "Back to visit notes" },
        title: "Add visit note",
        titleStyle: "headline-md",
        subtitle: `${p?.name} (${p?.code}) · Author: Dr. Karim Ahmed`,
        subtitleStyle: "caption",
      };
    },
  ],

  [
    /^\/patients\/([^/]+)\/notes\/([^/]+)\/review$/,
    (m) => {
      const p = getPatient(m[1]);
      return {
        kind: "title",
        wide: true,
        wrap: true,
        title: `Review extracted facts · ${p?.name}`,
        titleStyle: "title-lg",
        subtitle: "Human review before AI-extracted facts become active memory",
        subtitleStyle: "caption",
        actions: [{ label: "Approve all high confidence", variant: "outline-sm" }],
      };
    },
  ],

  [
    /^\/patients\/([^/]+)\/notes\/([^/]+)$/,
    (m) => {
      const note = getNote(m[1], m[2]);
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
          { label: "Edit note", variant: "outline-sm" },
          { label: "Review extracted facts", href: `/patients/${m[1]}/notes/${m[2]}/review`, variant: "primary-sm" },
        ],
      };
    },
  ],

  [
    /^\/patients\/([^/]+)\/memory$/,
    (m) => {
      const p = getPatient(m[1]);
      return {
        kind: "breadcrumb",
        crumbs: [
          { label: "Patients", href: "/patients" },
          { label: p?.name ?? "Patient", href: `/patients/${m[1]}` },
          { label: "Memory" },
        ],
        actions: [{ label: "Add memory manually", icon: "plus", variant: "primary-sm" }],
      };
    },
  ],

  [
    /^\/patients\/([^/]+)\/memory\/([^/]+)$/,
    (m) => {
      const item = getMemoryItem(m[1], m[2]);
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
        actions: [
          { label: "Edit", variant: "outline-sm" },
          { label: "Forget item", variant: "danger-sm" },
        ],
      };
    },
  ],

  [
    /^\/patients\/([^/]+)\/timeline$/,
    (m) => {
      const p = getPatient(m[1]);
      return {
        kind: "title",
        wide: true,
        patient: p,
        title: `${p?.name} · Decision Timeline`,
        titleStyle: "title-md",
        subtitle: p && patientSub(p),
        subtitleStyle: "mono",
        checkbox: { label: "Show memory changes", checked: true },
      };
    },
  ],

  // The Copilot workspace draws its own header inside the page.
  [/^\/patients\/([^/]+)\/chat$/, () => ({ kind: "none" })],

  [
    /^\/patients\/([^/]+)\/chat\/([^/]+)$/,
    (m) => {
      const session = getChatSession(m[1], m[2]);
      return {
        kind: "title",
        wide: true,
        wrap: true,
        back: { href: `/patients/${m[1]}/chat`, label: "Back to Copilot" },
        title: session?.title ?? "Copilot session",
        titleStyle: "title-lg",
        subtitle: session?.meta,
        subtitleStyle: "caption",
        actions: [
          { label: "Rename", variant: "outline-sm" },
          { label: "Continue session", href: `/patients/${m[1]}/chat`, variant: "primary-sm" },
        ],
      };
    },
  ],

  [
    /^\/patients\/([^/]+)\/follow-ups$/,
    (m) => {
      const p = getPatient(m[1]);
      return {
        kind: "title",
        wide: true,
        patient: p,
        title: `${p?.name} · Follow-ups`,
        titleStyle: "title-md",
        subtitle: p && patientSub(p),
        subtitleStyle: "mono",
        actions: [{ label: "Add follow-up", icon: "plus", variant: "primary" }],
      };
    },
  ],

  [
    /^\/follow-ups$/,
    () => ({
      kind: "title",
      title: "Follow-ups",
      titleStyle: "headline-lg",
      toggles: [
        { label: "List view", active: true },
        { label: "Week view", active: false },
      ],
    }),
  ],

  [/^\/search$/, () => ({ kind: "search" })],

  [
    /^\/audit$/,
    () => ({
      kind: "title",
      wrap: true,
      title: "Audit log",
      titleStyle: "headline-lg",
      subtitle: "Every change to patient memory is recorded.",
      subtitleStyle: "caption",
      actions: [{ label: "Export CSV", icon: "download", variant: "outline" }],
    }),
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
      actions: [{ label: "Reset demo data", variant: "outline-sm" }],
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
      actions: [{ label: "Save changes", variant: "primary-md" }],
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

export function getPageChrome(pathname) {
  const path = pathname.replace(/\/+$/, "") || "/";
  for (const [pattern, build] of MATCHERS) {
    const match = path.match(pattern);
    if (match) return build(match);
  }
  return { kind: "none" };
}
