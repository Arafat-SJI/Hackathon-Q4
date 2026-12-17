// Pure display helpers shared by the data layer. No server-only imports.

export const DEFAULT_TZ = "Asia/Dhaka";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "YYYY-MM-DD" for `date` in the given IANA time zone. */
export function isoDateInZone(date = new Date(), timeZone = DEFAULT_TZ) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function parseIsoDate(iso) {
  const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number);
  return { y, m, d };
}

/** "14 May 1992" from "1992-05-14". */
export function formatDob(iso) {
  if (!iso) return "—";
  const { y, m, d } = parseIsoDate(iso);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** "Dec 29" or "Dec 29, 2026" from "YYYY-MM-DD". */
export function formatShortDate(iso, withYear = false) {
  if (!iso) return "—";
  const { y, m, d } = parseIsoDate(iso);
  return `${MONTHS[m - 1]} ${d}${withYear ? `, ${y}` : ""}`;
}

/** Whole years between a date of birth and today (in the clinic time zone). */
export function ageFromDob(iso, timeZone = DEFAULT_TZ, now = new Date()) {
  if (!iso) return null;
  const birth = parseIsoDate(iso);
  const today = parseIsoDate(isoDateInZone(now, timeZone));
  let age = today.y - birth.y;
  if (today.m < birth.m || (today.m === birth.m && today.d < birth.d)) age -= 1;
  return age >= 0 ? age : null;
}

/** Days from `fromIso` to `toIso` (both YYYY-MM-DD). */
export function daysBetween(fromIso, toIso) {
  const a = parseIsoDate(fromIso);
  const b = parseIsoDate(toIso);
  return Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 86400000);
}

/** "Today", "Yesterday", "3d ago", "1w ago", "Nov 3" or "—" for a timestamp. */
export function relativeDay(timestamp, timeZone = DEFAULT_TZ, now = new Date()) {
  if (!timestamp) return "—";
  const then = new Date(timestamp);
  const diff = daysBetween(isoDateInZone(then, timeZone), isoDateInZone(now, timeZone));
  if (diff <= 0) return "Today";
  if (diff === 1) return "Yesterday";
  if (diff < 7) return `${diff}d ago`;
  if (diff < 30) return `${Math.floor(diff / 7)}w ago`;
  return formatShortDate(isoDateInZone(then, timeZone), diff > 330);
}

function zoneParts(date, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(date);
  return Object.fromEntries(parts.filter((p) => p.type !== "literal").map((p) => [p.type, Number(p.value)]));
}

/** "YYYY-MM-DDTHH:mm" (datetime-local value) for `date` in the given time zone. */
export function zonedLocalInput(date = new Date(), timeZone = DEFAULT_TZ) {
  const p = zoneParts(date, timeZone);
  const pad = (n) => String(n).padStart(2, "0");
  return `${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}`;
}

/** Converts a datetime-local value entered in `timeZone` to an ISO timestamp. Returns null if invalid. */
export function zonedLocalToIso(local, timeZone = DEFAULT_TZ) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(String(local ?? ""));
  if (!m) return null;
  const [y, mo, d, h, mi, s = "0"] = m.slice(1);
  const asUtc = Date.UTC(+y, +mo - 1, +d, +h, +mi, +s);
  if (Number.isNaN(asUtc)) return null;
  const p = zoneParts(new Date(asUtc), timeZone);
  const offset = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - asUtc;
  return new Date(asUtc - offset).toISOString();
}

/** "Dec 12, 2026 · 10:15 AM" in the clinic time zone. */
export function formatDateTime(timestamp, timeZone = DEFAULT_TZ) {
  if (!timestamp) return "—";
  const date = new Date(timestamp);
  const day = new Intl.DateTimeFormat("en-US", { timeZone, month: "short", day: "numeric", year: "numeric" }).format(date);
  const time = new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit" }).format(date);
  return `${day} · ${time}`;
}

/** "18 minutes ago", "1 hour ago", "2 days ago". */
export function timeAgo(timestamp, now = new Date()) {
  const seconds = Math.max(0, Math.round((now - new Date(timestamp)) / 1000));
  if (seconds < 60) return "Just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

/** "Thursday, December 17, 2026" in the clinic time zone. */
export function formatLongDate(timeZone = DEFAULT_TZ, now = new Date()) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(now);
}

export function greetingFor(timeZone = DEFAULT_TZ, now = new Date()) {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", hour12: false }).format(now),
  ) % 24;
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

/** "Dr. Karim Ahmed" -> "Dr. Karim"; "Sadia Islam" -> "Sadia". */
export function shortName(fullName) {
  const words = String(fullName ?? "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "";
  return /^(dr|nurse)\.?$/i.test(words[0]) && words[1] ? `${words[0]} ${words[1]}` : words[0];
}

export function initialsOf(name) {
  const words = String(name ?? "")
    .split(/\s+/)
    .filter((w) => w && !/^(dr|nurse)\.?$/i.test(w));
  return ((words[0]?.[0] ?? "?") + (words[1]?.[0] ?? "")).toUpperCase();
}

const AVATAR_TONES = [
  "bg-info-container text-on-info-container",
  "bg-cat-medication-bg text-cat-medication-text",
  "bg-primary-light text-on-primary-light",
  "bg-cat-decision-bg text-cat-decision-text",
  "bg-cat-owner-bg text-cat-owner-text",
  "bg-cat-context-bg text-cat-context-text",
];

/** Stable initials-avatar colour for a patient. */
export function avatarToneFor(seed) {
  let hash = 0;
  for (const ch of String(seed)) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

export const ROLE_LABELS = { admin: "Clinic Admin", doctor: "Doctor", nurse: "Nurse" };
export const roleLabelOf = (role) => ROLE_LABELS[role] ?? "Staff";

export const CATEGORY_LABELS = {
  allergy: "Allergy",
  medication: "Medication",
  decision: "Decision",
  reason: "Reason",
  follow_up: "Follow-up",
  context: "Context",
  owner: "Owner",
  preference: "Preference",
  other: "Other",
};

// Memory category -> Badge tone.
export const CATEGORY_TONES = {
  allergy: "allergy",
  medication: "medication",
  decision: "decision",
  reason: "reason",
  follow_up: "followup",
  context: "context",
  owner: "owner",
  preference: "neutral",
  other: "neutral",
};
