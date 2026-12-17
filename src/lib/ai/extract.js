import "server-only";
import { createHash } from "node:crypto";
import { generateText, Output } from "ai";
import { CHAT_MODEL, chatModel } from "@/lib/ai/openai";
import {
  MAX_OUTPUT_TOKENS,
  ModelExtractionResult,
  SYSTEM_PROMPT,
  buildPrompt,
  truncateNote,
} from "@/lib/ai/extraction-core.mjs";

/** Stable hash of the text that is sent for extraction (used to reuse stored results). */
export function noteTextHash(text) {
  return createHash("sha256").update(truncateNote(text)).digest("hex");
}

/**
 * One structured extraction call (gpt-4o-mini, output capped, at most 1 retry).
 * Call ONLY from an explicit user action. Returns { raw, model, usage }.
 */
export async function extractFacts({ text, noteType }) {
  const result = await generateText({
    model: chatModel(),
    system: SYSTEM_PROMPT,
    prompt: buildPrompt({ text, noteType }),
    output: Output.object({ schema: ModelExtractionResult }),
    maxOutputTokens: MAX_OUTPUT_TOKENS,
    maxRetries: 1,
    temperature: 0,
  });
  return {
    raw: result.output,
    model: CHAT_MODEL,
    usage: {
      prompt_tokens: result.usage?.inputTokens ?? null,
      completion_tokens: result.usage?.outputTokens ?? null,
    },
  };
}
