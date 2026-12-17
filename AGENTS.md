<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:clinic-decision-memory -->

## Clinic Decision Memory — project architecture & skills

- `ARCHITECTURE.md` (project root) is the single source of truth: product goal, tech stack, OpenAI $5 budget guardrails, Supabase schema & RLS, migration workflow, API contracts, the 30-route map, and the 5-phase roadmap. Read it before implementing anything, and update its Phase Status table after finishing a phase.
- Cursor rules: `.cursor/rules/clinic-architecture.mdc` (always applied).
- Cursor skills: `.cursor/skills/nextjs-app-router-js/SKILL.md`, `.cursor/skills/supabase-clinic-backend/SKILL.md`, `.cursor/skills/clinic-ai-memory-budget/SKILL.md`, `.cursor/skills/clinic-ui-preservation/SKILL.md`.
- JavaScript only (no `.ts`/`.tsx`). Preserve the existing Stitch UI and React Bits components. Never print or commit secrets from `.env`.

<!-- END:clinic-decision-memory -->
