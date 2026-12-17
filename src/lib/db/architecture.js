import "server-only";
import { aiConfigured } from "@/lib/ai/openai";

/**
 * Live system status for /architecture and GET /api/architecture/status.
 * Clinic-scoped counts via clinic_status(); AI is reported as configured yes/no only.
 * Never includes keys, URLs or any value from the environment.
 */
export async function getArchitectureStatus(ctx) {
  const started = Date.now();
  const { data, error } = await ctx.supabase.rpc("clinic_status");
  const latencyMs = Date.now() - started;
  const ai = { configured: aiConfigured() };

  if (error || !data) {
    if (error) console.error(`[architecture] status check failed: ${error.message}`);
    return { database: { reachable: false, latencyMs }, tables: [], allRls: null, migrations: null, tokens: null, ai, checkedAt: new Date().toISOString() };
  }
  const t = data.tokens ?? {};
  const promptTokens = Number(t.extraction_prompt_tokens ?? 0) + Number(t.chat_prompt_tokens ?? 0);
  const completionTokens = Number(t.extraction_completion_tokens ?? 0) + Number(t.chat_completion_tokens ?? 0);
  return {
    database: { reachable: true, latencyMs },
    tables: (data.tables ?? []).map((row) => ({ name: row.name, rows: Number(row.rows ?? 0), rls: Boolean(row.rls) })),
    allRls: Boolean(data.all_rls),
    migrations: { count: Number(data.migrations?.count ?? 0), latest: data.migrations?.latest ?? null },
    tokens: {
      extractionCalls: Number(t.extraction_calls ?? 0),
      chatCalls: Number(t.chat_calls ?? 0),
      answers: Number(t.answers ?? 0),
      answersWithoutModel: Number(t.answers_without_model ?? 0),
      promptTokens,
      completionTokens,
      totalTokens: promptTokens + completionTokens,
    },
    ai,
    checkedAt: data.checked_at ?? new Date().toISOString(),
  };
}
