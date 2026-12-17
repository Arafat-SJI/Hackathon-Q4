---
name: nextjs-app-router-js
description: Next.js 16 App Router conventions for Clinic Decision Memory in JavaScript only — proxy, Cache Components, async params, route handlers, server/client split. Use when adding or wiring pages, layouts, route handlers, or server actions in this project.
---

# Next.js 16 App Router (JavaScript) — Clinic Decision Memory

## Before writing code
- Read ARCHITECTURE.md (sections 3, 9, 10, 12) and AGENTS.md.
- This is Next.js 16.5.1. Read the relevant guide in node_modules/next/dist/docs/ (see index.md / llms.txt) before using an API you are unsure about. Heed deprecation notices.

## Language & files
- JavaScript only: .js, .mjs, and .jsx for existing React Bits. Never add .ts/.tsx or tsconfig.
- Import with the @/ alias (@/* -> ./src/*).
- Pages: src/app/**/page.js. Layouts: layout.js. Route handlers: src/app/api/**/route.js exporting GET/POST/PATCH/DELETE.
- Route groups (marketing), (auth), (app) do not appear in URLs. (app)/layout.js renders the signed-in shell.

## Next.js 16 specifics
- Middleware is src/proxy.js exporting proxy(request) and config.matcher. Keep the Supabase cookie refresh logic when adding guards.
- next.config.mjs has cacheComponents: true. Reading cookies() (Supabase server client) or other request data is dynamic; wrap such components in <Suspense> boundaries (the (app) layout already does this for shell pieces) or follow the Cache Components docs.
- params and searchParams are Promises: const { id } = await params;.
- cookies() and headers() from next/headers are async.
- Use redirect() / notFound() from next/navigation on the server; call notFound() for missing patients/notes/memory in another clinic.

## Server vs client
- Default to Server Components that load data with the Supabase server client and pass view-model props to existing presentational components.
- Use small "use client" components only for interactivity: forms, toggles, chat input, filters. Pass data as props; call route handlers or server actions from them; refresh with router.refresh() after mutations.
- Never import server-only modules (admin client, OpenAI client, secrets) into client components.

## API route handlers
- Return Response.json(data) or Response.json({ error: { code, message } }, { status }).
- 401 unauthenticated, 403 other clinic / forbidden, 404 not found, 422 validation. Validate input with zod where installed.
- Use the cookie-based server client so RLS applies. Use the service-role admin client only for seed, demo reset, onboarding.

## Quality
- Keep metadata exports on pages.
- Run npm run lint and npm run build before finishing; fix errors you introduced.
