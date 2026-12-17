import "server-only";
import {
  CATEGORY_LABELS,
  CATEGORY_TONES,
  DEFAULT_TZ,
  daysBetween,
  formatLongDate,
  formatShortDate,
  greetingFor,
  isoDateInZone,
  roleLabelOf,
  shortName,
  timeAgo,
} from "@/lib/db/format";
import { listRecentPatients } from "@/lib/db/patients";

async function count(query) {
  const { count: total, error } = await query;
  if (error) throw new Error(`Dashboard query failed: ${error.message}`);
  return total ?? 0;
}

const head = (ctx, table) => ctx.supabase.from(table).select("id", { count: "exact", head: true });

// Bar heights available as static Tailwind classes (0 ... 16).
const BAR_HEIGHTS = [
  "h-0.5", "h-1", "h-2", "h-3", "h-4", "h-5", "h-6", "h-7", "h-8",
  "h-9", "h-10", "h-11", "h-12", "h-13", "h-14", "h-15", "h-16",
];
const barClass = (n, max) => BAR_HEIGHTS[max ? Math.min(16, Math.round((n / max) * 16)) : 0];

// Categories that make up the top / bottom stacked segments of each chart bar.
const TOP = new Set(["allergy", "medication"]);
const TOP_COLORS = { allergy: "bg-cat-allergy", medication: "bg-cat-medication" };

function buildMemoryBars(rows, timeZone, now) {
  // Seven 2-day buckets covering the last 14 days (oldest first).
  const today = isoDateInZone(now, timeZone);
  const buckets = Array.from({ length: 7 }, (_, i) => ({ top: 0, bottom: 0, topCat: "allergy", endsAgo: (6 - i) * 2 }));
  const topCounts = buckets.map(() => ({ allergy: 0, medication: 0 }));

  for (const row of rows) {
    const ago = daysBetween(isoDateInZone(new Date(row.created_at), timeZone), today);
    if (ago < 0 || ago > 13) continue;
    const index = 6 - Math.floor(ago / 2);
    if (TOP.has(row.category)) {
      buckets[index].top += 1;
      topCounts[index][row.category] += 1;
    } else buckets[index].bottom += 1;
  }

  const max = Math.max(1, ...buckets.map((b) => b.top), ...buckets.map((b) => b.bottom));
  return buckets.map((b, i) => {
    const topCat = topCounts[i].medication > topCounts[i].allergy ? "medication" : "allergy";
    const label =
      b.endsAgo === 0
        ? "Today"
        : formatShortDate(isoDateInZone(new Date(now.getTime() - b.endsAgo * 86400000), timeZone));
    return {
      label,
      top: [barClass(b.top, max), TOP_COLORS[topCat]],
      bottom: [barClass(b.bottom, max), "bg-cat-decision"],
      total: b.top + b.bottom,
    };
  });
}

function activityFor(row, now) {
  const actor = row.actor?.full_name ?? "Someone";
  const patientName = row.patient?.full_name;
  const who = shortName(actor);
  const base = { id: row.id, time: timeAgo(row.created_at, now) };

  switch (row.action) {
    case "patient.created":
      return { ...base, icon: "user-plus", iconTone: "bg-primary-light text-on-primary-light", text: [`${who} added patient `, { strong: patientName ?? "a patient" }] };
    case "patient.updated":
      return { ...base, icon: "file-text", iconTone: "bg-primary-light text-on-primary-light", text: [`${who} updated details for `, { strong: patientName ?? "a patient" }] };
    case "patient.archived":
      return { ...base, icon: "file-warning", iconTone: "bg-warning-container text-on-warning-container", text: [`${who} archived `, { strong: patientName ?? "a patient" }] };
    case "patient.restored":
      return { ...base, icon: "check-circle-2", iconTone: "bg-success-container text-on-success-container", text: [`${who} restored `, { strong: patientName ?? "a patient" }] };
    case "settings.updated":
      return { ...base, icon: "settings", iconTone: "bg-light-surface-subtle text-light-on-surface-subtle", text: [`${who} updated `, { strong: row.entity_type === "clinic" ? "clinic settings" : "their profile" }] };
    default:
      return { ...base, icon: "shield-check", iconTone: "bg-success-container text-on-success-container", text: [row.summary ?? `${who} made a change`] };
  }
}

/** Everything the dashboard renders, shaped like the old src/data/dashboard.js exports. */
export async function getDashboard(ctx) {
  const timeZone = ctx.clinic?.timezone || DEFAULT_TZ;
  const now = new Date();
  const today = isoDateInZone(now, timeZone);
  const weekAgo = new Date(now.getTime() - 7 * 86400000).toISOString();
  const fortnightAgo = new Date(now.getTime() - 14 * 86400000).toISOString();
  const weekAhead = isoDateInZone(new Date(now.getTime() + 7 * 86400000), timeZone);
  const openStatuses = ["open", "in_progress"];

  const [
    totalPatients,
    newPatients,
    activeMemory,
    verifiedMemory,
    memoryReviewCount,
    dueThisWeek,
    overdue,
    notesThisWeek,
    answers,
    citedAnswers,
    categories,
    reviewRows,
    followUpRows,
    activityRows,
    recentPatients,
    chartRows,
  ] = await Promise.all([
    count(head(ctx, "patients").is("archived_at", null)),
    count(head(ctx, "patients").is("archived_at", null).gte("created_at", weekAgo)),
    count(head(ctx, "memory_items").eq("status", "active")),
    count(head(ctx, "memory_items").eq("status", "active").eq("verified", true)),
    count(head(ctx, "memory_items").eq("status", "pending_review")),
    count(head(ctx, "follow_ups").in("status", openStatuses).lte("due_date", weekAhead)),
    count(head(ctx, "follow_ups").in("status", openStatuses).lt("due_date", today)),
    count(head(ctx, "visit_notes").gte("created_at", weekAgo)),
    count(head(ctx, "chat_messages").eq("role", "assistant")),
    count(head(ctx, "chat_messages").eq("role", "assistant").not("citations", "eq", "[]")),
    ctx.supabase.from("memory_items").select("category").eq("status", "active").limit(1000),
    ctx.supabase
      .from("visit_notes")
      .select("id, title, visit_at, patient_id, extracted_json, patient:patients(full_name)")
      .eq("extraction_status", "pending_review")
      .order("extracted_at", { ascending: false })
      .limit(100),
    ctx.supabase
      .from("follow_ups")
      .select("id, description, due_date, status, owner_name, patient_id, patient:patients(full_name), owner:profiles!follow_ups_owner_id_fkey(full_name)")
      .in("status", openStatuses)
      .order("due_date", { ascending: true, nullsFirst: false })
      .limit(5),
    ctx.supabase
      .from("audit_logs")
      .select("id, action, summary, entity_type, created_at, actor:profiles(full_name), patient:patients(full_name)")
      .order("created_at", { ascending: false })
      .limit(5),
    listRecentPatients(ctx, 5),
    ctx.supabase.from("memory_items").select("category, created_at").gte("created_at", fortnightAgo).limit(1000),
  ]);

  // Phase 3: extracted facts wait inside pending_review notes until a human approves them.
  const pendingNotes = reviewRows.data ?? [];
  const pendingFacts = pendingNotes.flatMap((n) =>
    (Array.isArray(n.extracted_json?.facts) ? n.extracted_json.facts : []).map((f, i) => ({ note: n, fact: f, i })),
  );
  const reviewCount = memoryReviewCount + pendingFacts.length;

  const categoryCount = new Set((categories.data ?? []).map((r) => r.category)).size;
  const verifiedPct = activeMemory ? Math.round((verifiedMemory / activeMemory) * 100) : null;
  const citedPct = answers ? Math.round((citedAnswers / answers) * 100) : null;

  const primaryKpis = [
    {
      label: "Total patients",
      icon: "users",
      iconTone: "text-primary",
      value: totalPatients,
      note: newPatients ? `+${newPatients} added this week` : "No new patients this week",
      noteTone: newPatients ? "text-success" : "text-light-on-surface-subtle",
    },
    {
      label: "Memory items stored",
      icon: "brain",
      iconTone: "text-primary",
      value: activeMemory,
      note: categoryCount ? `Across ${categoryCount} clinical ${categoryCount === 1 ? "category" : "categories"}` : "No memory stored yet",
      noteTone: "text-light-on-surface-subtle",
    },
    {
      label: "Items needing review",
      icon: "clock",
      iconTone: "text-warning",
      value: reviewCount,
      valueTone: reviewCount ? "text-warning" : undefined,
      note: "Extracted from recent notes",
      noteTone: "text-light-on-surface-subtle",
    },
    {
      label: "Follow-ups due this week",
      icon: "calendar-clock",
      iconTone: "text-accent",
      value: dueThisWeek,
      note: overdue ? `${overdue} overdue` : "None overdue",
      noteTone: overdue ? "text-danger" : "text-light-on-surface-subtle",
    },
  ];

  const qualityKpis = [
    { label: "Notes added this week", value: String(notesThisWeek), icon: "file-text", iconBox: "bg-primary-light text-on-primary-light" },
    { label: "AI answers with citations", value: citedPct === null ? "—" : `${citedPct}%`, icon: "sparkles", ai: true },
    {
      label: "Memory items verified",
      value: verifiedPct === null ? "—" : `${verifiedPct}%`,
      valueTone: verifiedPct ? "text-success" : undefined,
      icon: "shield-check",
      iconBox: "bg-success-container text-on-success-container",
    },
  ];

  const reviewItems = pendingFacts.slice(0, 5).map(({ note, fact, i }) => ({
    id: `${note.id}-${i}`,
    patient: note.patient?.full_name ?? "Patient",
    patientId: note.patient_id,
    category: CATEGORY_LABELS[fact.category] ?? "Other",
    tone: CATEGORY_TONES[fact.category] ?? "neutral",
    text: fact.fact_text,
    source: `Source: ${note.title ?? "Visit note"} · ${formatShortDate(isoDateInZone(new Date(note.visit_at), timeZone))}`,
    href: `/patients/${note.patient_id}/notes/${note.id}/review`,
  }));

  const upcomingFollowUps = (followUpRows.data ?? []).map((f) => {
    const diff = f.due_date ? daysBetween(today, f.due_date) : null;
    const isOverdue = diff !== null && diff < 0;
    const soon = diff !== null && diff >= 0 && diff <= 7;
    return {
      id: f.id,
      patient: f.patient?.full_name ?? "Patient",
      reason: f.description,
      due: f.due_date ? formatShortDate(f.due_date, true) : "No due date",
      dueOverdue: isOverdue,
      owner: f.owner?.full_name ?? f.owner_name ?? "Unassigned",
      status: isOverdue ? "Overdue" : soon ? "Due soon" : "Scheduled",
      statusTone: isOverdue ? "danger" : soon ? "warning" : "success",
    };
  });

  const recentActivity = (activityRows.data ?? []).map((row) => activityFor(row, now));

  const recentPatientRows = recentPatients.map((p) => ({
    id: p.id,
    patient: p,
    lastVisit: p.lastVisit,
    memory: `${p.memoryCount} ${p.memoryCount === 1 ? "item" : "items"}`,
    followUp: p.followUpCount ? (p.nextFollowUpTone === "danger" ? "Overdue" : `${p.followUpCount} due`) : "None",
    followUpTone: p.followUpCount ? (p.nextFollowUpTone === "danger" ? "danger" : "warning") : "neutral",
  }));

  const fullName = ctx.profile.full_name || "";
  return {
    meta: {
      greeting: `${greetingFor(timeZone, now)}${fullName ? `, ${shortName(fullName)}` : ""}`,
      date: formatLongDate(timeZone, now),
      awaiting: reviewCount,
      role: roleLabelOf(ctx.profile.role),
    },
    primaryKpis,
    qualityKpis,
    reviewItems,
    reviewTotal: reviewCount,
    upcomingFollowUps,
    recentActivity,
    recentPatientRows,
    memoryBars: buildMemoryBars(chartRows.data ?? [], timeZone, now),
    quickPatientId: recentPatients[0]?.id ?? null,
  };
}
