"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import FormAlert from "@/components/auth/FormAlert";
import Button from "@/components/ui/Button";
import { requestJson } from "@/lib/client/api";

function useDemoAction() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function run(url, body) {
    setPending(true);
    setError("");
    const result = await requestJson(url, { method: "POST", body });
    setPending(false);
    if (!result.ok) {
      setError(result.error.message);
      return null;
    }
    router.refresh();
    return result.data;
  }
  return { pending, error, run };
}

function Toggle({ checked, onChange, label, hint }) {
  return (
    <label className="flex items-start gap-2 text-body-md text-light-on-surface cursor-pointer">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 accent-primary" />
      <span>
        {label}
        {hint ? <span className="block text-caption text-light-on-surface-subtle">{hint}</span> : null}
      </span>
    </label>
  );
}

/** Hidden form targeted by the top bar's "Reset demo data" button (form="demo-reset-form"). */
export function DemoResetForm({ needsConfirm }) {
  const { pending, error, run } = useDemoAction();
  async function onSubmit(event) {
    event.preventDefault();
    if (pending) return;
    if (needsConfirm && !window.confirm("Reset Ayesha Rahman's demo data to the pre-demo baseline?")) return;
    await run("/api/demo/reset");
  }
  return (
    <form id="demo-reset-form" onSubmit={onSubmit} aria-busy={pending}>
      {pending ? <FormAlert tone="success" icon="loader-2">Resetting the demo…</FormAlert> : null}
      <FormAlert>{error}</FormAlert>
    </form>
  );
}

export function StartDemoButton() {
  const { pending, error, run } = useDemoAction();
  return (
    <div className="flex flex-col gap-2">
      <Button variant="primary-md" icon="plus" disabled={pending} onClick={() => run("/api/demo/reset")}>
        {pending ? "Preparing…" : "Load the demo patient"}
      </Button>
      <FormAlert>{error}</FormAlert>
    </div>
  );
}

export function SessionAControls({ aiReady }) {
  const { pending, error, run } = useDemoAction();
  const [live, setLive] = useState(false);
  return (
    <div className="flex flex-col gap-gutter-sm pt-2 border-t border-light-outline">
      <Toggle
        checked={live}
        onChange={setLive}
        label="Use live AI extraction"
        hint={aiReady ? "Off by default: the stored extraction is used and costs no tokens." : "AI is not configured; the stored extraction is used."}
      />
      <Button
        variant="primary-md"
        icon="sparkles"
        disabled={pending || (live && !aiReady)}
        onClick={() => run("/api/demo/session-a", { live })}
      >
        {pending ? "Saving note and memory…" : "Record Session A"}
      </Button>
      <FormAlert>{error}</FormAlert>
    </div>
  );
}

export function EndSessionButton({ sessionId }) {
  const { pending, error, run } = useDemoAction();
  return (
    <div className="flex flex-col gap-2 pt-2 border-t border-light-outline">
      <Button variant="outline-sm" icon="check-circle-2" disabled={pending} onClick={() => run(`/api/chat/sessions/${sessionId}/end`)}>
        {pending ? "Ending…" : "End Session A"}
      </Button>
      <FormAlert>{error}</FormAlert>
    </div>
  );
}

export function SessionBControls({ aiReady, enabled }) {
  const { pending, error, run } = useDemoAction();
  const [asNurse, setAsNurse] = useState(true);
  const [live, setLive] = useState(false);
  return (
    <div className="flex flex-col gap-gutter-sm pt-2 border-t border-ai-border">
      <Toggle checked={asNurse} onChange={setAsNurse} label="Start Session B as Nurse Sadia (hand-off)" />
      <Toggle
        checked={live}
        onChange={setLive}
        label="Use live AI answer"
        hint={aiReady ? "Off by default: the answer is built from retrieved memory with no model call." : "AI is not configured; retrieved-memory mode is used."}
      />
      <Button
        variant="primary-md"
        icon="brain"
        disabled={!enabled || pending || (live && !aiReady)}
        onClick={() => run("/api/demo/session-b", { as_nurse: asNurse, live })}
      >
        {pending ? "Recalling…" : "Ask in Session B"}
      </Button>
      {!enabled ? <p className="text-caption text-on-ai-surface">End Session A first.</p> : null}
      <FormAlert>{error}</FormAlert>
    </div>
  );
}
