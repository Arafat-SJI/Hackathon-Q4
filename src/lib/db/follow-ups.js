import "server-only";
import { logAudit } from "@/lib/audit";
import { DEFAULT_TZ, daysBetween, formatShortDate, initialsOf, isoDateInZone } from "@/lib/db/format";
import { UUID_RE } from "@/lib/db/validation";

const SELECT =
  "id, clinic_id, patient_id, memory_id, source_note_id, description, owner_id, owner_name, due_date, priority, status, completed_at, created_at, updated_at, " +
  "patient:patients(full_name, patient_code), owner:profiles!follow_ups_owner_id_fkey(full_name, avatar_url), " +
  "completer:profiles!follow_ups_completed_by_fkey(full_name), source_note:visit_notes(title, visit_at)";

const OPEN = ["open", "in_progress"];
const PRIORITY_VIEW = {
  high: ["High priority", "danger"],
  normal: ["Normal priority", "warning"],
  low: ["Low priority", "neutral"],
};

const tz = (ctx) => ctx.clinic?.timezone || DEFAULT_TZ;
const addDays = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

/** "Overdue" / "Due today" / "Due soon" are derived from due_date, never stored. */
function derivedStatus(row, today) {
  if (row.status === "completed") return ["completed", "Completed", "success"];
  if (row.status === "cancelled") return ["cancelled", "Cancelled", "neutral"];
  if (!row.due_date) return ["open", row.status === "in_progress" ? "In progress" : "No due date", "info"];
  const diff = daysBetween(today, row.due_date);
  if (diff < 0) return ["overdue", "Overdue", "danger"];
  if (diff === 0) return ["today", "Due today", "warning"];
  if (diff <= 7) return ["soon", "Due soon", "warning"];
  return ["scheduled", row.status === "in_progress" ? "In progress" : "Scheduled", "success"];
}

function toView(row, today) {
  const [statusKey, status, statusTone] = derivedStatus(row, today);
  const [priority, priorityTone] = PRIORITY_VIEW[row.priority] ?? PRIORITY_VIEW.normal;
  const owner = row.owner?.full_name ?? row.owner_name ?? "Unassigned";
  const note = row.source_note;
  return {
    id: row.id,
    patientId: row.patient_id,
    patient: row.patient?.full_name ?? "Patient",
    patientCode: row.patient?.patient_code ?? "",
    title: row.description,
    description: row.description,
    due: row.due_date ? formatShortDate(row.due_date, true) : "No due date",
    dueDate: row.due_date ?? "",
    dueDanger: statusKey === "overdue",
    owner,
    ownerId: row.owner_id ?? "",
    ownerPerson: { name: owner, avatar: row.owner?.avatar_url ?? null, initials: initialsOf(owner) },
    priorityKey: row.priority,
    priority,
    priorityTone,
    statusKey,
    rawStatus: row.status,
    status,
    statusTone,
    open: OPEN.includes(row.status),
    completed: row.status === "completed",
    completedBy: row.completer?.full_name ?? null,
    source: note ? `${note.title || "Visit note"} (${formatShortDate(note.visit_at.slice(0, 10))})` : "Added manually",
    sourceHref: row.source_note_id ? `/patients/${row.patient_id}/notes/${row.source_note_id}` : null,
  };
}

export async function loadFollowUp(ctx, id) {
  if (!UUID_RE.test(String(id ?? ""))) return null;
  const { data, error } = await ctx.supabase.from("follow_ups").select(SELECT).eq("id", id).maybeSingle();
  if (error) throw new Error(`Could not load the follow-up: ${error.message}`);
  return data;
}

/** Active staff of the clinic, for owner filters and reassignment. */
export async function listStaffOptions(ctx) {
  const { data } = await ctx.supabase
    .from("profiles")
    .select("id, full_name, role")
    .eq("clinic_id", ctx.clinic.id)
    .eq("is_active", true)
    .order("full_name");
  return (data ?? []).map((p) => ({ value: p.id, label: p.full_name || "Unnamed staff" }));
}

export const FOLLOW_UP_FILTERS = {
  status: ["open", "overdue", "soon", "completed", "all"],
  range: ["all", "today", "week", "overdue"],
};

/**
 * Clinic-wide follow-ups (Stitch screen 22): KPIs + rows.
 * filters: { status: open|overdue|soon|completed|all, owner: uuid|"me"|"", range: all|today|week|overdue }.
 */
export async function listClinicFollowUps(ctx, { status = "open", owner = "", range = "all" } = {}) {
  const today = isoDateInZone(new Date(), tz(ctx));
  const weekEnd = addDays(today, 6);
  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString();
  const head = () => ctx.supabase.from("follow_ups").select("id", { count: "exact", head: true });

  let request = ctx.supabase.from("follow_ups").select(SELECT).order("due_date", { ascending: true, nullsFirst: false }).limit(300);
  if (status === "completed") request = request.eq("status", "completed").order("completed_at", { ascending: false });
  else if (status !== "all") request = request.in("status", OPEN);
  if (status === "overdue" || range === "overdue") request = request.lt("due_date", today);
  if (status === "soon") request = request.gte("due_date", today).lte("due_date", addDays(today, 7));
  if (range === "today") request = request.eq("due_date", today);
  if (range === "week") request = request.gte("due_date", today).lte("due_date", weekEnd);
  const ownerId = owner === "me" ? ctx.user.id : owner;
  if (ownerId && UUID_RE.test(ownerId)) request = request.eq("owner_id", ownerId);

  const [rows, dueToday, dueWeek, overdue, doneWeek] = await Promise.all([
    request,
    head().in("status", OPEN).eq("due_date", today),
    head().in("status", OPEN).gte("due_date", today).lte("due_date", weekEnd),
    head().in("status", OPEN).lt("due_date", today),
    head().eq("status", "completed").gte("completed_at", weekAgo),
  ]);
  for (const r of [rows, dueToday, dueWeek, overdue, doneWeek]) {
    if (r.error) throw new Error(`Could not load follow-ups: ${r.error.message}`);
  }
  const plain = "text-light-on-surface-subtle";
  return {
    kpis: [
      { label: "Due today", value: dueToday.count ?? 0, tone: plain, valueTone: "text-light-on-surface", href: "/follow-ups?range=today" },
      { label: "Due this week", value: dueWeek.count ?? 0, tone: plain, valueTone: "text-light-on-surface", href: "/follow-ups?range=week" },
      { label: "Overdue", value: overdue.count ?? 0, tone: "text-danger", valueTone: "text-danger", href: "/follow-ups?status=overdue" },
      { label: "Completed this week", value: doneWeek.count ?? 0, tone: "text-success", valueTone: "text-success", href: "/follow-ups?status=completed" },
    ],
    rows: (rows.data ?? []).map((r) => toView(r, today)),
  };
}

/** Per-patient follow-ups (Stitch screen 21). filter: open|soon|completed. */
export async function listPatientFollowUps(ctx, patientId, { filter = "open" } = {}) {
  const today = isoDateInZone(new Date(), tz(ctx));
  const { data, error } = await ctx.supabase
    .from("follow_ups")
    .select(SELECT)
    .eq("patient_id", patientId)
    .order("due_date", { ascending: true, nullsFirst: false })
    .limit(200);
  if (error) throw new Error(`Could not load follow-ups: ${error.message}`);
  const all = (data ?? []).map((r) => toView(r, today));
  const open = all.filter((f) => f.open);
  const soon = open.filter((f) => ["overdue", "today", "soon"].includes(f.statusKey));
  const completed = all.filter((f) => f.completed).sort((a, b) => String(b.dueDate).localeCompare(String(a.dueDate)));
  const items = filter === "completed" ? completed : filter === "soon" ? soon : open;
  return { items, counts: { open: open.length, soon: soon.length, completed: completed.length } };
}

async function ownerInClinic(ctx, ownerId) {
  if (!ownerId) return true;
  const { data } = await ctx.supabase.from("profiles").select("id").eq("id", ownerId).eq("clinic_id", ctx.clinic.id).maybeSingle();
  return Boolean(data);
}

function audit(ctx, row, action, summary, before, after) {
  return logAudit(
    {
      clinicId: ctx.clinic.id,
      actorId: ctx.user.id,
      patientId: row.patient_id,
      memoryId: row.memory_id ?? null,
      noteId: row.source_note_id ?? null,
      entityType: "follow_up",
      entityId: row.id,
      action,
      summary,
      before,
      after,
    },
    ctx.supabase,
  );
}

const clip = (s) => (String(s).length > 80 ? `${String(s).slice(0, 77)}...` : String(s));

export async function createFollowUp(ctx, patient, value) {
  if (!(await ownerInClinic(ctx, value.owner_id))) {
    return { error: { code: "invalid_input", message: "Choose a staff member from your clinic.", fields: { owner_id: "Choose a staff member from your clinic." } }, status: 422 };
  }
  const { data, error } = await ctx.supabase
    .from("follow_ups")
    .insert({
      clinic_id: ctx.clinic.id,
      patient_id: patient.id,
      description: value.description,
      owner_id: value.owner_id ?? null,
      due_date: value.due_date ?? null,
      priority: value.priority ?? "normal",
      status: "open",
      created_by: ctx.user.id,
      is_demo: Boolean(patient.isDemo),
    })
    .select(SELECT)
    .single();
  if (error) return { error: { code: "create_failed", message: "Could not add the follow-up." }, status: 500 };
  await audit(ctx, data, "follow_up.created", `Added follow-up "${clip(data.description)}" for ${patient.name}`, null, {
    description: data.description,
    due_date: data.due_date,
    owner: data.owner?.full_name ?? null,
    priority: data.priority,
  });
  return { item: data };
}

/**
 * PATCH /api/follow-ups/[id]: { action: complete|reopen|cancel|update, description?, due_date?, priority?, owner_id?, reason? }.
 * "update" covers edit and reassign; audit action is follow_up.reassigned when only the owner changes.
 */
export async function updateFollowUp(ctx, row, action, value) {
  const now = new Date().toISOString();
  let update;
  let auditAction;
  let summary;
  if (action === "complete") {
    if (row.status === "completed") return { unchanged: true };
    update = { status: "completed", completed_at: now, completed_by: ctx.user.id };
    auditAction = "follow_up.completed";
    summary = `Completed follow-up "${clip(row.description)}"`;
  } else if (action === "reopen") {
    if (OPEN.includes(row.status)) return { unchanged: true };
    update = { status: "open", completed_at: null, completed_by: null };
    auditAction = "follow_up.reopened";
    summary = `Reopened follow-up "${clip(row.description)}"`;
  } else if (action === "cancel") {
    if (row.status === "cancelled") return { unchanged: true };
    update = { status: "cancelled" };
    auditAction = "follow_up.cancelled";
    summary = `Cancelled follow-up "${clip(row.description)}"`;
  } else {
    update = {};
    for (const key of ["description", "due_date", "priority", "owner_id"]) {
      if (key in value && (value[key] ?? null) !== (row[key] ?? null)) update[key] = value[key];
    }
    if (!Object.keys(update).length) return { unchanged: true };
    if ("owner_id" in update && !(await ownerInClinic(ctx, update.owner_id))) {
      return { error: { code: "invalid_input", message: "Choose a staff member from your clinic.", fields: { owner_id: "Choose a staff member from your clinic." } }, status: 422 };
    }
    if ("owner_id" in update) update.owner_name = null;
    const keys = Object.keys(update).filter((k) => k !== "owner_name");
    auditAction = keys.length === 1 && keys[0] === "owner_id" ? "follow_up.reassigned" : "follow_up.updated";
    summary = `${auditAction === "follow_up.reassigned" ? "Reassigned" : "Edited"} follow-up "${clip(row.description)}" (${keys.join(", ")})`;
  }

  const { data, error } = await ctx.supabase
    .from("follow_ups")
    .update({ ...update, updated_at: now })
    .eq("id", row.id)
    .eq("updated_at", row.updated_at)
    .select(SELECT)
    .maybeSingle();
  if (error) return { error: { code: "update_failed", message: "Could not save the follow-up." }, status: 500 };
  if (!data) return { error: { code: "conflict", message: "This follow-up changed in the meantime. Reload and try again." }, status: 409 };

  const pick = (r) => ({
    status: r.status,
    description: r.description,
    due_date: r.due_date,
    priority: r.priority,
    owner: r.owner?.full_name ?? r.owner_name ?? null,
  });
  await audit(ctx, row, auditAction, `${summary}${value.reason ? ` (Reason: ${value.reason})` : ""}`, pick(row), pick(data));
  return { item: data };
}

export function followUpJson(row, ctx) {
  return toView(row, isoDateInZone(new Date(), tz(ctx)));
}
