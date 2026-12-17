import "server-only";
import { createOpenAI } from "@ai-sdk/openai";

// Budget rule (ARCHITECTURE.md section 4): only these two models.
export const CHAT_MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";
export const EMBEDDING_MODEL = process.env.OPENAI_EMBEDDING_MODEL || "text-embedding-3-small";

export class AiNotConfiguredError extends Error {
  constructor() {
    super("AI extraction is not configured on the server.");
    this.name = "AiNotConfiguredError";
  }
}

/** True when an API key is present. Never exposes the key itself. */
export function aiConfigured() {
  return Boolean(process.env.OPENAI_API_KEY);
}

let provider = null;

function getProvider() {
  if (!aiConfigured()) throw new AiNotConfiguredError();
  provider ??= createOpenAI({ apiKey: process.env.OPENAI_API_KEY });
  return provider;
}

export function chatModel() {
  return getProvider()(CHAT_MODEL);
}

export function embeddingModel() {
  return getProvider().embedding(EMBEDDING_MODEL);
}
