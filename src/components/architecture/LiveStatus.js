"use client";

import { useState } from "react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { requestJson } from "@/lib/client/api";

const fmt = (n) => new Intl.NumberFormat("en-US").format(n ?? 0);

function Stat({ label, value, tone, children }) {
  return (
    <div className="p-gutter-md rounded-md bg-light-background border border-light-outline flex flex-col gap-1">
      <span className="text-label-sm text-light-on-surface-subtle">{label}</span>
      {tone ? (
        <Badge tone={tone} className="self-start">
          {value}
        </Badge>
      ) : (
        <span className="font-title text-title-md text-light-on-surface tabular-nums">{value}</span>
      )}
      {children ? <span className="text-caption text-light-on-surface-subtle">{children}</span> : null}
    </div>
  );
}

/** Live status from GET /api/architecture/status. Shows yes/no and counts only, never secret values. */
export default function LiveStatus({ initial }) {
  const [status, setStatus] = useState(initial);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function refresh() {
    setPending(true);
    setError("");
    const result = await requestJson("/api/architecture/status");
    setPending(false);
    if (result.ok) setStatus(result.data);
    else setError(result.error.message);
  }

  const t = status.tokens;
  return (
    <section className="bg-light-surface border border-light-outline rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <h2 className="font-title text-title-lg text-light-on-surface">Live system status</h2>
        <div className="flex items-center gap-2">
          <span className="text-caption text-light-on-surface-subtle" suppressHydrationWarning>
            Checked {new Date(status.checkedAt).toLocaleTimeString()}
          </span>
          <Button variant="outline-sm" icon={pending ? "loader-2" : "history"} disabled={pending} onClick={refresh}>
            {pending ? "Checking…" : "Refresh"}
          </Button>
        </div>
      </div>
      {error ? (
        <p role="alert" className="text-caption text-danger">
          {error}
        </p>
      ) : null}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        <Stat
          label="Database"
          value={status.database.reachable ? "Reachable" : "Unreachable"}
          tone={status.database.reachable ? "success" : "danger"}
        >
          {status.database.reachable ? `Round trip ${status.database.latencyMs} ms` : "Supabase did not respond"}
        </Stat>
        <Stat
          label="Row-level security"
          value={status.allRls ? "Enabled on all tables" : status.allRls === false ? "Missing on a table" : "Unknown"}
          tone={status.allRls ? "success" : "danger"}
        >
          {status.migrations ? `${status.migrations.count} migrations applied` : null}
        </Stat>
        <Stat label="AI configured" value={status.ai.configured ? "Yes" : "No"} tone={status.ai.configured ? "success" : "warning"}>
          Calls happen only when staff click extract or ask.
        </Stat>
        <Stat label="AI tokens used (this clinic)" value={t ? fmt(t.totalTokens) : "—"}>
          {t
            ? `${fmt(t.extractionCalls)} extractions · ${fmt(t.chatCalls)} model answers · ${fmt(t.answersWithoutModel)} answers with no model call`
            : null}
        </Stat>
      </div>
    </section>
  );
}
