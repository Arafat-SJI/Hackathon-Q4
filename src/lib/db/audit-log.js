import "server-only";
import { DEFAULT_TZ, roleLabelOf } from "@/lib/db/format";
import { UUID_RE } from "@/lib/db/validation";

export const AUDIT_PAGE_SIZE = 25;

// Filter labels from the Stitch screen (24) -> stored audit actions.
export const ACTION_GROUPS = {
  created: { label: "Created", actions: ["patient.created", "note.created", "memory.created", "follow_up.created"] },
  extracted: { label: "Extracted", actions: ["note.extracted", "note.extraction_failed"] },
  approved: { label: "Approved", actions: ["memory.approved", "note.approved", "note.rejected", "memory.superseded"] },
  edited: { label: "Edited", actions: ["memory.edited", "patient.updated", "note.updated", "follow_up.updated", "follow_up.reassigned"] },
  verified: { label: "Verified", actions: ["memory.verified"] },
  forgotten: { label: "Forgotten", actions: ["memory.forgotten"] },
  restored: { label: "Restored", actions: ["memory.restored", "patient.restored", "follow_up.reopened"] },
  cited: { label: "Cited in answer", actions: ["memory.cited"] },
  answered: { label: "Copilot answered", actions: ["chat.answered"] },
  followups: { label: "Follow-up completed", actions: ["follow_up.completed", "follow_up.cancelled"] },
  other: { label: "Settings & demo", actions: ["settings.updated", "demo.reset", "demo.session_a", "demo.session_b", "patient.archived"] },
};

const RANGES = { today: 1, "7d": 7, "30d": 30, all: null };

const ACTION_CLASS = {
  created: "bg-primary-light text-on-primary-light",
  extracted: "bg-ai-surface text-on-ai-surface",
  approved: "bg-success-container text-on-success-container",
  edited: "bg-warning-container text-on-warning-container",
  verified: "bg-success-container text-on-success-container",
  forgotten: "bg-danger-container text-on-danger-container",
  restored: "bg-info-container text-on-info-container",
  cited: "bg-ai-surface text-on-ai-surface",
  answered: "bg-ai-surface text-on-ai-surface",
  followups: "bg-success-container text-on-success-container",
  other: "bg-light-surface-subtle text-light-on-surface-subtle",
};

const GROUP_OF = new Map(Object.entries(ACTION_GROUPS).flatMap(([key, g]) => g.actions.map((a) => [a, key])));

const ACTION_LABELS = {
  "memory.superseded": "Superseded",
  "note.rejected": "Rejected",
  "follow_up.cancelled": "Follow-up cancelled",
  "follow_up.reassigned": "Reassigned",
  "follow_up.reopened": "Reopened",
  "note.extraction_failed": "Extraction failed",
  "patient.archived": "Archived",
  "settings.updated": "Settings updated",
  "demo.reset": "Demo reset",
  "demo.session_a": "Demo Session A",
  "demo.session_b": "Demo Session B",
};

function labelFor(action) {
  if (ACTION_LABELS[action]) return ACTION_LABELS[action];
  const group = GROUP_OF.get(action);
  return group ? ACTION_GROUPS[group].label : action;
}

function timeLabel(ts, zone) {
  const d = new Date(ts);
  const day = new Intl.DateTimeFormat("en-US", { timeZone: zone, month: "short", day: "numeric", year: "numeric" }).format(d);
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit" }).format(d);
  return `${day}, ${time}`;
}

export function normalizeAuditFilters(input = {}) {
  const get = (k) => (typeof input[k] === "string" ? input[k] : "");
  const page = Math.max(1, Math.min(1000, Number.parseInt(get("page"), 10) || 1));
  return {
    patientId: UUID_RE.test(get("patient_id")) ? get("patient_id") : "",
    actorId: UUID_RE.test(get("actor_id")) ? get("actor_id") : "",
    action: ACTION_GROUPS[get("action")] ? get("action") : "",
    range: get("range") in RANGES ? get("range") : "30d",
    page,
  };
}

function query(ctx, filters, select, opts) {
  let request = ctx.supabase.from("audit_logs").select(select, opts).order("created_at", { ascending: false });
  if (filters.patientId) request = request.eq("patient_id", filters.patientId);
  if (filters.actorId) request = request.eq("actor_id", filters.actorId);
  if (filters.action) request = request.in("action", ACTION_GROUPS[filters.action].actions);
  const days = RANGES[filters.range];
  if (days) request = request.gte("created_at", new Date(Date.now() - days * 86400000).toISOString());
  return request;
}

const ROW_SELECT =
  "id, action, summary, entity_type, created_at, patient_id, memory_id, note_id, metadata, " +
  "actor:profiles(full_name, role), patient:patients(full_name, patient_code)";

function toRow(r, zone) {
  const group = GROUP_OF.get(r.action) ?? "other";
  const actor = r.actor?.full_name ? `${r.actor.full_name} (${roleLabelOf(r.actor.role)})` : "System";
  let href = null;
  if (r.patient_id && r.memory_id) href = `/patients/${r.patient_id}/memory/${r.memory_id}`;
  else if (r.patient_id && r.note_id) href = `/patients/${r.patient_id}/notes/${r.note_id}`;
  else if (r.patient_id && r.metadata?.session_id) href = `/patients/${r.patient_id}/chat/${r.metadata.session_id}`;
  return {
    id: r.id,
    time: timeLabel(r.created_at, zone),
    iso: r.created_at,
    staff: actor,
    patient: r.patient?.full_name ?? "—",
    patientId: r.patient_id,
    actionKey: r.action,
    action: labelFor(r.action),
    actionClass: ACTION_CLASS[group],
    details: r.summary ?? r.action,
    href,
  };
}

/** Audit trail (Stitch screen 24): filtered, paginated rows + filter options. */
export async function listAudit(ctx, filters) {
  const zone = ctx.clinic?.timezone || DEFAULT_TZ;
  const from = (filters.page - 1) * AUDIT_PAGE_SIZE;
  let [rows, patients, staff] = await Promise.all([
    query(ctx, filters, ROW_SELECT, { count: "exact" }).range(from, from + AUDIT_PAGE_SIZE - 1),
    ctx.supabase.from("patients").select("id, full_name").order("full_name").limit(500),
    ctx.supabase.from("profiles").select("id, full_name, role").eq("clinic_id", ctx.clinic.id).order("full_name"),
  ]);
  // PostgREST answers PGRST103 when the page starts past the last row.
  if (rows.error?.code === "PGRST103") rows = await query(ctx, filters, "id", { count: "exact", head: true });
  if (rows.error) throw new Error(`Could not load the audit log: ${rows.error.message}`);
  const total = rows.count ?? 0;
  return {
    rows: (Array.isArray(rows.data) ? rows.data : []).map((r) => toRow(r, zone)),
    total,
    page: filters.page,
    pages: Math.max(1, Math.ceil(total / AUDIT_PAGE_SIZE)),
    pageSize: AUDIT_PAGE_SIZE,
    options: {
      patients: (patients.data ?? []).map((p) => ({ value: p.id, label: p.full_name })),
      staff: (staff.data ?? []).map((p) => ({ value: p.id, label: `${p.full_name || "Unnamed"} (${roleLabelOf(p.role)})` })),
      actions: Object.entries(ACTION_GROUPS).map(([value, g]) => ({ value, label: g.label })),
    },
  };
}

const csvCell = (v) => {
  const s = String(v ?? "");
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

/** CSV export of the filtered audit log (max 5,000 rows). */
export async function auditCsv(ctx, filters) {
  const zone = ctx.clinic?.timezone || DEFAULT_TZ;
  const { data, error } = await query(ctx, filters, ROW_SELECT).limit(5000);
  if (error) throw new Error(`Could not export the audit log: ${error.message}`);
  const lines = [["Timestamp (UTC)", "Local time", "Staff member", "Patient", "Action", "Action code", "Details"].join(",")];
  for (const r of data ?? []) {
    const row = toRow(r, zone);
    lines.push([r.created_at, row.time, row.staff, row.patient, row.action, r.action, row.details].map(csvCell).join(","));
  }
  return `${lines.join("\n")}\n`;
}
