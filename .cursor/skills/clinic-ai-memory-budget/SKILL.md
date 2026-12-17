---
name: clinic-ai-memory-budget
description: Low-cost OpenAI usage through the Vercel AI SDK for Clinic Decision Memory — structured extraction, human review, memory-first retrieval, grounded citations, and strict $5 budget guardrails. Use when implementing note extraction, review, copilot chat, search ranking, or anything that calls OpenAI.
---

# AI memory pipeline & $5 budget — Clinic Decision Memory

## Budget rules (mandatory)
- Only $5 of OpenAI credit. Use gpt-4o-mini (OPENAI_MODEL) and text-embedding-3-small (OPENAI_EMBEDDING_MODEL) only.
- Never call OpenAI on page load, render, layout, proxy, prefetch, polling, or mount effects. Only on explicit user actions: extract note, re-extract, send copilot question, run demo Session B.
- Always set an explicit output cap (maxOutputTokens in current AI SDK — check installed docs): extraction <= 900, copilot <= 350, other <= 300.
- Keep prompts short. Truncate notes to ~6,000 chars. Send at most 12 memory items (~300 chars each) and at most the last 4 chat messages.
- Max 1 retry. Reuse stored extraction if the note is unchanged. Reuse an identical question's stored answer in the same session.
- Record model and token usage on visit_notes and chat_messages.
- OPENAI_API_KEY is server-only.

## Packages
- Phase 3 installs ai, @ai-sdk/openai, zod. Create the provider with createOpenAI from @ai-sdk/openai and read model names from env with the defaults above.
- Check the installed AI SDK major version docs for API names (generateObject / Output.object, maxOutputTokens).

## Structured extraction
- zod schema: facts[] of { category enum [allergy, medication, decision, reason, follow_up, context, owner, preference, other], title, fact_text, source_quote (verbatim substring), confidence 0..1, owner_name nullable, due_in_days nullable, due_date nullable }, max 15 facts.
- Extract only facts explicitly stated in the note; never invent.
- Store raw result in visit_notes.extracted_json with status pending_review. Nothing becomes active memory without review (unless clinic setting require_review is false).
- Detect conflicts with existing active memory of the same category and show them on the review screen.
- Approval writes memory_items (active, verified, next cite_no), follow_ups for follow_up facts, memory_revisions, audit_logs.

## Memory-first copilot
1. Retrieve BEFORE generating: patient's active memory_items, clinic-scoped. Always include active allergies and current medications; add keyword matches (search_tsv, ILIKE, pg_trgm). Embeddings optional and only if keyword retrieval finds fewer than 2 items.
2. Cap at 12 items, label [M1], [M2] using cite_no.
3. If nothing relevant, answer that it is not recorded (avoid an unnecessary model call).
4. Ask gpt-4o-mini for structured output { answer with [M#] markers, cited: string[], insufficient_memory: boolean } with a short system prompt: answer only from MEMORY, cite ids, no new medical advice.
5. Drop citations not in the retrieved set. Convert markers to answer_parts chips { cite, memory_id } linking to /patients/[id]/memory/[memoryId] and the source note.
6. Save user and assistant chat_messages with citations and retrieved ids; audit memory.cited.
- Forgotten or superseded items must never be retrieved.

## Zero-Token Testing Rule (Hard Limit)
- **Never call OpenAI during any test, smoke test, seed, build, or verification step.**
- Test extraction, review, memory retrieval, citation mapping, and copilot endpoints using unit mocks/stubs or pre-seeded/stored fixtures (`extracted_json`, seeded `memory_items`, and stubbed model responses).
- Leave real OpenAI calls strictly for when the human user clicks **Extract** or **Send** in the live app.
