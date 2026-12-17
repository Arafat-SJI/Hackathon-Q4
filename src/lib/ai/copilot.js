import "server-only";
import { generateText, Output } from "ai";
import { CHAT_MODEL, chatModel } from "@/lib/ai/openai";
import {
  COPILOT_MAX_OUTPUT_TOKENS,
  COPILOT_SYSTEM_PROMPT,
  CopilotAnswer,
  buildCopilotPrompt,
} from "@/lib/ai/copilot-core.mjs";

/**
 * One grounded answer from retrieved memory (gpt-4o-mini, output capped, max 1 retry).
 * Call ONLY when the user sends a question. Returns { raw, model, usage }.
 */
export async function generateCopilotAnswer({ question, items, history }) {
  const result = await generateText({
    model: chatModel(),
    system: COPILOT_SYSTEM_PROMPT,
    prompt: buildCopilotPrompt({ question, items, history }),
    output: Output.object({ schema: CopilotAnswer }),
    maxOutputTokens: COPILOT_MAX_OUTPUT_TOKENS,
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
