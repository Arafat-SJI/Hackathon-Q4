import "server-only";
import { createClient } from "@/lib/supabase/server";

/**
 * Append one row to audit_logs. Call it after every successful mutation.
 *
 * Uses the caller's cookie client so RLS applies (the insert policy requires
 * clinic_id = the caller's clinic and actor_id = the caller). Pass `supabase`
 * to reuse the request's client.
 *
 * Never throws: a failed audit write is logged (message only, no payload) and
 * reported in the return value so callers can decide what to do.
 *
 * @param {object} entry
 * @param {string} entry.clinicId
 * @param {string} entry.actorId
 * @param {string} entry.action        e.g. "patient.created"
 * @param {string} [entry.summary]     human readable details
 * @param {string} [entry.patientId]
 * @param {string} [entry.memoryId]
 * @param {string} [entry.noteId]
 * @param {string} [entry.entityType]  "patient" | "profile" | "clinic" | ...
 * @param {string} [entry.entityId]
 * @param {object} [entry.before]      state before the change
 * @param {object} [entry.after]       state after the change
 * @param {object} [entry.metadata]
 * @param {object} [supabase]          optional existing cookie client
 * @returns {Promise<{ ok: boolean, error?: string }>}
 */
export async function logAudit(entry, supabase) {
  const client = supabase ?? (await createClient());
  const { error } = await client.from("audit_logs").insert({
    clinic_id: entry.clinicId,
    actor_id: entry.actorId,
    patient_id: entry.patientId ?? null,
    memory_id: entry.memoryId ?? null,
    note_id: entry.noteId ?? null,
    entity_type: entry.entityType ?? null,
    entity_id: entry.entityId ?? null,
    action: entry.action,
    summary: entry.summary ?? null,
    before_json: entry.before ?? null,
    after_json: entry.after ?? null,
    metadata: entry.metadata ?? null,
  });

  if (error) {
    console.error(`[audit] could not write "${entry.action}": ${error.message}`);
    return { ok: false, error: error.message };
  }
  return { ok: true };
}
