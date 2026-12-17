# Clinic Decision Memory — Architecture & Implementation Blueprint

> **Single source of truth for this project.** Every implementation phase (Cursor prompts 1–5) must read this file first, follow it, and update the **Phase Status** table at the end when a phase is finished.
>
> Related files: [AGENTS.md](./AGENTS.md) (Next.js 16 rules) · [.cursor/rules/clinic-architecture.mdc](./.cursor/rules/clinic-architecture.mdc) · skills in [.cursor/skills/](./.cursor/skills/)

---

## Table of contents

1. [Project overview & hackathon goal](#1-project-overview--hackathon-goal)
2. [Current state of the codebase](#2-current-state-of-the-codebase)
3. [Tech stack](#3-tech-stack)
4. [Strict OpenAI $5 budget guardrails](#4-strict-openai-5-budget-guardrails)
5. [Environment variables](#5-environment-variables)
6. [Target folder structure](#6-target-folder-structure)
7. [Supabase database schema & RLS design](#7-supabase-database-schema--rls-design)
8. [Migration workflow](#8-migration-workflow)
9. [Auth, onboarding & route guards](#9-auth-onboarding--route-guards)
10. [API routes & data flow](#10-api-routes--data-flow)
11. [AI pipelines](#11-ai-pipelines)
12. [Exact 30-route map](#12-exact-30-route-map)
13. [UI preservation rules](#13-ui-preservation-rules)
14. [Seed & demo data](#14-seed--demo-data)
15. [5-phase implementation roadmap](#15-5-phase-implementation-roadmap)
16. [Definition of done & verification](#16-definition-of-done--verification)
17. [Phase status](#17-phase-status)

---

## 1. Project overview & hackathon goal

**Clinic Decision Memory** is the SJ Innovation Q4 Hackathon entry for **Innovation Area 4: Context Engineering & Persistent Memory**.

**Problem.** Clinic staff write visit notes, but the *why* behind decisions (allergies, medication changes, reasons, follow-ups and their owners) gets lost between visits and between staff members. A generic chatbot answers from the chat window only and forgets everything once the session ends.

**Solution.** A memory-first clinical copilot:

1. **Structured patient memory extraction.** A visit note is sent to the AI, which extracts structured facts in fixed categories: **Allergy, Medication, Decision, Reason, Follow-up, Context, Owner** (plus preference/other when needed).
2. **Human-in-the-loop review.** Extracted facts are shown on a review screen with confidence, source quote and conflict warnings. Staff approve, edit or reject each fact. Only approved facts become active memory.
3. **Memory-first retrieval.** Before *every* copilot answer, the server retrieves the patient's **active** memory items from Supabase Postgres and injects them as numbered context (`[M1]`, `[M2]`, …).
4. **Grounded, cited answers.** The copilot must answer only from retrieved memory and cite the memory IDs it used. Citations are clickable and link to the memory item and its source note. If memory has no answer, the copilot says so instead of inventing facts.
5. **Memory Panel.** Staff can **view, edit, verify and forget** (soft-delete with reason) memory items. Every change is versioned (`memory_revisions`) and audited (`audit_logs`).
6. **Session A → Session B demo proof.**
   - **Session A (Record):** Dr. Karim writes Ayesha Rahman's consultation note → extraction → review → facts saved to memory.
   - **End session:** the chat/session ends (simulating leaving and coming back later).
   - **Session B (Recall):** Nurse Sadia, in a new session, asks *"Why was Ayesha's antibiotic changed?"* → the copilot retrieves the saved memory and answers with citations `[M1]` Decision: *Switched Amoxicillin → Azithromycin* and `[M2]` Allergy: *Penicillin — rash in 2024*.
   - This proves persistent memory across sessions and users.

**Disclaimer (already in the UI footer):** decision-support tool, not a diagnostic system. Never present AI output as medical advice.

---

## 2. Current state of the codebase

Inspected on 2026-12-17 before implementation.

| Area | State |
| --- | --- |
| Frontend | **Complete, Stitch-designed, responsive UI** for all 30 routes. Pages render **static sample data** from `src/data/*.js`. |
| Forms & buttons | Not wired. `src/components/ui/Button.js` renders `<button type="button">` ("design only: buttons do not submit anything yet"). Auth pages use `<Button href="/dashboard">` links instead of real submits. |
| Backend | **None.** No `src/app/api/`, no `supabase/`, no `scripts/`. |
| Supabase clients | Present: `src/lib/supabase/client.js` (browser), `src/lib/supabase/server.js` (server, cookie-based), `src/proxy.js` (refreshes session via `supabase.auth.getClaims()`, **no route guards yet**). |
| Supabase DB | Postgres 17.12. `public` contains only a leftover `profiles` table (`id, email, full_name, role user_role default 'patient', created_at, updated_at`) with RLS "read/update own", plus trigger `on_auth_user_created` → `public.handle_new_user()` (SECURITY DEFINER). Enum `user_role` = `admin, doctor, receptionist, lab, pharmacy, patient`. **0 profiles, 0 auth users.** Extensions installed: `pgcrypto`, `uuid-ossp`, `supabase_vault`, `pg_stat_statements`. Available but not installed: `vector` 0.8.2, `pg_trgm` 1.6, `unaccent` 1.1. |
| AI packages | `ai`, `@ai-sdk/openai` **not installed**. `zod` 4.6.7 is present transitively (add it explicitly in Phase 3). |
| Env | Set: `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ACCESS_TOKEN`, `AI_PROVIDER=openai`, `OPENAI_API_KEY`, `OPENAI_MODEL=gpt-4o-mini`, `OPENAI_EMBEDDING_MODEL=text-embedding-3-small`. |
| Cursor config | No `.cursor/` existed before this blueprint. |
| Git | Clean working tree, 2 commits. `.env*` is git-ignored. |

**Implication:** implementation = connect the existing UI to real data and logic. Do **not** redesign pages.

### Existing data modules (shapes to mirror in DB view-models)

- `src/data/patients.js`: `patients`, `patientById`, `getPatient`, `nextPatientCode` — fields `id` (slug like `ayesha-rahman`), `code` (`P-0012`), `name`, `initials`, `avatar`, `age`, `sex`, `allergies`, `allergyBanner`, `medsSummary`, `memoryCount`, `reviewCount`, `followUpCount`, `nextFollowUp`, `lastVisit`, `dob`, `phone`, `emergency`, `doctor`.
- `src/data/clinical.js`: `overviews`, `notes`/`getNote`/`notesFor`, `memoryCounts`, `memoryItems`/`getMemoryItem`/`memoryFor`, `timelines`, `followUpItems`/`followUpsFor`, `chats`, `chatSessions`/`getChatSession`. Notes use `segments` (strings or `{ mark: category, text }`) for highlights. Chat answers are arrays of strings and `{ cite: "M1" }` chips.
- `src/data/dashboard.js`, `src/data/global.js` (follow-ups, search, audit filters/rows, demo steps, architecture loop steps + `dataModel`, settings nav, staff), `src/data/navigation.js`, `src/data/page-chrome.js` (top-bar titles/breadcrumbs).

Keep these files as **UI fixtures / fallbacks / seed source**; pages should read from the database once their phase is implemented.

---

## 3. Tech stack

| Layer | Choice (exact versions from `package.json`) |
| --- | --- |
| Framework | **Next.js `16.5.1` App Router**, **JavaScript only — no TypeScript** (`.js`/`.jsx`/`.mjs`; `components.json` has `"tsx": false`). `src/proxy.js` replaces middleware. |
| UI runtime | React `19.3.1`, React DOM `19.3.1` |
| Styling | Tailwind CSS `4.3.3` (+ `@tailwindcss/turbopack` `4.3.3`, `@tailwindcss/forms` `^0.5.11`), design tokens in `src/app/globals.css` |
| Components | Stitch-built components in `src/components/**`; React Bits in `src/components/reactbits/` (`Aurora`, `CountUp`, `SplitText`, `SpotlightCard`, `StarBorder`); `lucide-react` `^1.92.0` icons via `@/components/ui/Icon`; `motion` `^12.43.0`, `gsap` `^3.15.1`, `@gsap/react` `^2.1.2` |
| Fonts | `@fontsource-variable/inter`, `@fontsource-variable/jetbrains-mono` |
| Database / Auth | Supabase Postgres + Supabase Auth via `@supabase/supabase-js` `^2.120.1` and `@supabase/ssr` `^0.12.7` |
| AI | **Vercel AI SDK**: `ai` + `@ai-sdk/openai` + `zod` (install in Phase 3) → OpenAI `gpt-4o-mini` (chat/extraction) and `text-embedding-3-small` (optional embeddings) |
| Lint / build | ESLint `^10.17.0` + `eslint-config-next` `16.5.1`; `npm run build` |

**Next.js 16 notes (read `node_modules/next/dist/docs/` before coding):**
- `next.config.mjs` enables `cacheComponents: true` and `partialPrefetching: true`. Anything that reads cookies/headers (Supabase server client, auth) is dynamic and must sit inside a `<Suspense>` boundary or use the caching patterns documented for Cache Components. The `(app)` layout already wraps shell pieces in `<Suspense>`.
- `params` and `searchParams` in pages are **Promises** — `await` them.
- Route handlers live in `src/app/api/**/route.js` and export `GET`/`POST`/`PATCH`/`DELETE`.
- Server Actions (`"use server"`) are allowed for form mutations as an alternative to route handlers, but the contracts in §10 must still hold.

**Path alias:** `@/*` → `./src/*` (`jsconfig.json`).

---

## 4. Strict OpenAI $5 budget guardrails

The OpenAI account has **$5 of credit**. It must last through development, testing and the live demo.

1. **Models:** only `gpt-4o-mini` (`OPENAI_MODEL`) and `text-embedding-3-small` (`OPENAI_EMBEDDING_MODEL`). Never use larger models.
2. **Only on explicit user action:** never call OpenAI on page load, render, prefetch, layout, proxy, cron, polling or `useEffect` on mount. Allowed triggers:
   - user clicks **"Save & extract"** / **"Extract memory"** on a note,
   - user clicks **"Re-extract"** (explicit),
   - user sends a **copilot question**,
   - user clicks **"Run Session B"** in the demo.
3. **Output caps:** always pass an explicit output token limit (`maxOutputTokens` in current AI SDK; check the installed version's docs) — extraction ≤ **900**, copilot answer ≤ **350**, anything else ≤ **300**.
4. **Compact prompts:** short system prompts, no repeated instructions, send only the note text (truncate notes to ~6,000 characters) or at most **12** retrieved memory items, each trimmed to ~300 characters. Include at most the **last 4** chat messages of history.
5. **Structured output:** use `generateObject` (or the installed SDK's structured-output equivalent) with a zod schema so extraction returns compact JSON, not prose.
6. **Retrieval first, embeddings optional:** default retrieval is **hybrid Postgres** (structured filters on `patient_id`/`status`/`category` + full-text `search_tsv` + `pg_trgm` similarity). Embeddings are optional: only embed a memory item once when it is approved/edited, and only embed a question if hybrid retrieval returns fewer than 2 items. Store vectors in `memory_items.embedding` only if `pgvector` is enabled.
7. **No duplicate extraction:** if a note already has extraction status `pending_review` or `approved` and its text is unchanged, return the stored result instead of calling OpenAI again.
8. **Cache identical copilot questions** within a session (same `session_id` + same normalized question → reuse stored answer).
9. **Log usage:** store `prompt_tokens`, `completion_tokens` and `model` on `visit_notes` (extraction) and `chat_messages` (answers) so the `/architecture` page can show usage.
10. **Graceful fallback:** if OpenAI fails or the key is missing, return a clear error in the UI; never retry in a loop (max 1 retry).
11. **Testing:** test UI and data flows with seeded data; call the real API only for a few end-to-end checks.

---

## 5. Environment variables

Defined in `.env` (git-ignored). **Never print, log, commit or hard-code secret values.**

| Variable | Used by | Exposed to browser? |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | auth redirect URLs | yes |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase clients, proxy | yes |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase clients, proxy | yes |
| `SUPABASE_SERVICE_ROLE_KEY` | server-only admin client (seed, demo reset, onboarding clinic creation) | **never** |
| `SUPABASE_ACCESS_TOKEN` | `scripts/apply-migrations.mjs` (Management API) | **never** |
| `AI_PROVIDER` | `openai` | no |
| `OPENAI_API_KEY` | server-only AI calls | **never** |
| `OPENAI_MODEL` | `gpt-4o-mini` | no |
| `OPENAI_EMBEDDING_MODEL` | `text-embedding-3-small` | no |

Rules: secrets are read only in server code (`route.js`, server actions, server-only libs, scripts). Add `import "server-only"` to admin/AI modules if available, otherwise keep them out of any `"use client"` import chain.

---

## 6. Target folder structure

```
D:\Hac-Q4
├─ ARCHITECTURE.md                 ← this file
├─ AGENTS.md
├─ .cursor/
│  ├─ rules/clinic-architecture.mdc
│  └─ skills/
│     ├─ nextjs-app-router-js/SKILL.md
│     ├─ supabase-clinic-backend/SKILL.md
│     ├─ clinic-ai-memory-budget/SKILL.md
│     └─ clinic-ui-preservation/SKILL.md
├─ supabase/
│  └─ migrations/
│     ├─ 0000_base_profiles.sql
│     ├─ 0001_extensions_and_helpers.sql
│     ├─ 0002_clinics_profiles.sql
│     ├─ 0003_patients_notes.sql
│     ├─ 0004_memory_followups.sql
│     ├─ 0005_chat_audit.sql
│     └─ 0006_rls_policies.sql
├─ scripts/
│  ├─ apply-migrations.mjs         ← applies migrations via Management API
│  ├─ seed-demo.mjs                ← seeds demo clinic, staff, patients, Session A memory
│  └─ db-query.mjs                 ← optional read-only helper for verification
└─ src/
   ├─ proxy.js                     ← session refresh + route guards
   ├─ app/
   │  ├─ (marketing)/ (auth)/ (app)/ access-denied/   ← existing pages
   │  ├─ auth/callback/route.js    ← email confirmation / password recovery exchange
   │  ├─ auth/signout/route.js
   │  └─ api/                      ← backend route handlers (see §10)
   ├─ components/                  ← existing Stitch UI (preserve)
   ├─ data/                        ← sample fixtures (fallback / seed source)
   └─ lib/
      ├─ supabase/client.js        ← existing browser client
      ├─ supabase/server.js        ← existing cookie server client
      ├─ supabase/admin.js         ← service-role client, server-only
      ├─ auth/session.js           ← getCurrentProfile(), requireProfile()
      ├─ db/                       ← query helpers / view-model mappers per entity
      ├─ audit.js                  ← logAudit()
      ├─ ai/openai.js              ← AI SDK provider + model getters
      ├─ ai/extract.js             ← note → structured memory
      ├─ ai/retrieve.js            ← memory-first retrieval
      └─ ai/copilot.js             ← grounded answer generation
```

---

## 7. Supabase database schema & RLS design

### 7.1 Design principles

- **Multi-tenant by clinic.** Every clinical table carries `clinic_id`. RLS limits every row to the signed-in user's clinic.
- **UUID primary keys** (`gen_random_uuid()`). Routes `/patients/[id]`, `.../notes/[noteId]`, `.../memory/[memoryId]`, `.../chat/[sessionId]` use these UUIDs. Resolve the patient **server-side** and call `notFound()` when missing or in another clinic.
- **Human-readable codes.** `patients.patient_code` (`P-0012`), `memory_items.cite_no` (per-patient 1, 2, 3… displayed as `M1`, `M2`).
- **Soft delete for memory.** "Forget" sets `status = 'forgotten'`; rows are never physically deleted by the app.
- **Text + CHECK constraints** instead of new enums (easier to migrate). Reuse the existing `user_role` enum on `profiles`.
- **`updated_at`** maintained by a shared trigger `public.set_updated_at()`.

### 7.2 Handling the existing `profiles` table

`public.profiles` already exists (leftover, empty). Phase 1 migration **alters** it rather than dropping it:
- add `clinic_id uuid references public.clinics(id)`, `title text`, `avatar_url text`, `is_active boolean not null default true`, `onboarded_at timestamptz`;
- replace `handle_new_user()` so new users get a profile with `full_name` from metadata and role mapped from metadata (`Doctor`→`doctor`, `Nurse`→`nurse`, `Clinic Admin`→`admin`), default `doctor` when unknown; `clinic_id` stays null until onboarding;
- keep `role` as `public.user_role`; allowed app roles: `admin` (Clinic Admin), `doctor`, `nurse`.

```sql
alter type public.user_role add value if not exists 'nurse';
```
(Run `ALTER TYPE ... ADD VALUE` in its own migration statement; new enum values cannot be used in the same transaction on older PG — on PG 17 it is allowed after commit, so keep it in `0001` and use it from `0002`.)

### 7.3 Tables

#### `clinics`
| column | type | notes |
| --- | --- | --- |
| id | uuid pk | `gen_random_uuid()` |
| name | text not null | |
| slug | text unique | optional |
| address, phone, email | text | settings page |
| timezone | text not null default 'Asia/Dhaka' | |
| settings | jsonb not null default '{}' | `require_review` (bool, default true), `show_allergy_banner` (bool, default true), `include_forgotten_in_audit` (always true) |
| is_demo | boolean not null default false | demo clinic marker |
| created_by | uuid references auth.users | |
| created_at, updated_at | timestamptz | |

#### `profiles` (existing, extended)
| column | type | notes |
| --- | --- | --- |
| id | uuid pk | = `auth.users.id` |
| clinic_id | uuid → clinics | null until onboarding |
| email | text | |
| full_name | text | |
| role | public.user_role not null | `admin`, `doctor`, `nurse` |
| title | text | e.g. "Consultant Physician" |
| avatar_url | text | |
| is_active | boolean | |
| onboarded_at | timestamptz | null → redirect to `/onboarding` |
| created_at, updated_at | timestamptz | |

#### `patients`
| column | type | notes |
| --- | --- | --- |
| id | uuid pk | used in URLs |
| clinic_id | uuid not null → clinics | |
| patient_code | text not null | unique per clinic, `P-0001` |
| full_name | text not null | |
| dob | date | |
| sex | text check in ('F','M','Other') | |
| phone | text | |
| email | text | |
| address | text | |
| emergency_contact_name, emergency_contact_relation, emergency_contact_phone | text | |
| primary_doctor_id | uuid → profiles | |
| avatar_url | text | |
| is_demo | boolean not null default false | |
| archived_at | timestamptz | soft archive |
| created_by | uuid → profiles | |
| created_at, updated_at | timestamptz | |

Unique: `(clinic_id, patient_code)`.

#### `visit_notes`
| column | type | notes |
| --- | --- | --- |
| id | uuid pk | |
| clinic_id | uuid not null → clinics | |
| patient_id | uuid not null → patients on delete cascade | |
| author_id | uuid → profiles | |
| title | text | |
| note_type | text not null default 'consultation' check in ('consultation','follow_up','handoff','phone','other') | UI labels: Consultation, Follow-up, Handoff |
| visit_at | timestamptz not null default now() | |
| raw_text | text not null | the note |
| extraction_status | text not null default 'draft' check in ('draft','extracting','pending_review','approved','rejected','failed') | |
| extracted_json | jsonb | raw structured extraction (draft facts) awaiting review |
| extraction_model | text | |
| prompt_tokens, completion_tokens | integer | budget tracking |
| extracted_at, reviewed_at | timestamptz | |
| reviewed_by | uuid → profiles | |
| session_label | text | e.g. 'Session A' for demo |
| is_demo | boolean default false | |
| created_at, updated_at | timestamptz | |

#### `memory_items`
| column | type | notes |
| --- | --- | --- |
| id | uuid pk | |
| clinic_id | uuid not null → clinics | |
| patient_id | uuid not null → patients on delete cascade | |
| cite_no | integer not null | per-patient sequence → displayed `M{cite_no}` |
| category | text not null check in ('allergy','medication','decision','reason','follow_up','context','owner','preference','other') | |
| title | text | short label |
| fact_text | text not null | |
| details | jsonb not null default '{}' | e.g. `{ drug, dose, reaction, owner_name }` |
| status | text not null default 'active' check in ('pending_review','active','superseded','forgotten','rejected') | only `active` is retrieved by the copilot |
| verified | boolean not null default false | |
| verified_by | uuid → profiles | |
| verified_at | timestamptz | |
| confidence | numeric(4,3) | 0–1 |
| source_note_id | uuid → visit_notes on delete set null | |
| source_quote | text | exact span from the note (for highlight) |
| supersedes_id | uuid → memory_items | conflict resolution |
| forgotten_at | timestamptz | |
| forgotten_by | uuid → profiles | |
| forget_reason | text | required when forgetting |
| embedding | extensions.vector(1536) | **optional**; add only if pgvector enabled |
| search_tsv | tsvector generated always as (to_tsvector('english', coalesce(title,'') || ' ' || fact_text)) stored | keyword retrieval |
| is_demo | boolean default false | |
| created_by | uuid → profiles | |
| created_at, updated_at | timestamptz | |

Unique: `(patient_id, cite_no)`.

#### `memory_revisions` (shown as "History" on memory detail; UI fixture calls it `memory_history`)
| column | type | notes |
| --- | --- | --- |
| id | uuid pk | |
| clinic_id | uuid not null → clinics | |
| memory_id | uuid not null → memory_items on delete cascade | |
| actor_id | uuid → profiles | |
| change_type | text not null check in ('created','extracted','approved','edited','verified','forgotten','restored','superseded','rejected') | |
| previous_text | text | |
| new_text | text | |
| previous_json, new_json | jsonb | |
| reason | text | |
| created_at | timestamptz default now() | |

#### `follow_ups`
| column | type | notes |
| --- | --- | --- |
| id | uuid pk | |
| clinic_id | uuid not null → clinics | |
| patient_id | uuid not null → patients on delete cascade | |
| memory_id | uuid → memory_items on delete set null | linked follow-up memory |
| source_note_id | uuid → visit_notes on delete set null | |
| description | text not null | |
| owner_id | uuid → profiles | |
| owner_name | text | when owner is a name from the note not matched to staff |
| due_date | date | |
| priority | text not null default 'normal' check in ('low','normal','high') | |
| status | text not null default 'open' check in ('open','in_progress','completed','cancelled') | "Overdue"/"Due soon" are **derived** from `due_date` in the UI |
| completed_at | timestamptz | |
| completed_by | uuid → profiles | |
| is_demo | boolean default false | |
| created_by | uuid → profiles | |
| created_at, updated_at | timestamptz | |

#### `chat_sessions`
| column | type | notes |
| --- | --- | --- |
| id | uuid pk | |
| clinic_id | uuid not null → clinics | |
| patient_id | uuid not null → patients on delete cascade | |
| title | text | |
| session_label | text | 'Session A', 'Session B', or null |
| created_by | uuid → profiles | |
| ended_at | timestamptz | set by "End session" |
| is_demo | boolean default false | |
| created_at, updated_at | timestamptz | |

#### `chat_messages`
| column | type | notes |
| --- | --- | --- |
| id | uuid pk | |
| clinic_id | uuid not null → clinics | |
| session_id | uuid not null → chat_sessions on delete cascade | |
| role | text not null check in ('user','assistant','system') | |
| content | text not null | plain answer text |
| answer_parts | jsonb | array of strings and `{ cite: "M1", memory_id }` for rendering chips |
| citations | jsonb not null default '[]' | `[{ cite: "M1", memory_id, category, text, source_note_id }]` |
| retrieved_memory_ids | uuid[] | what memory-first retrieval returned |
| retrieved_count | integer | |
| model | text | |
| prompt_tokens, completion_tokens | integer | |
| created_by | uuid → profiles | |
| created_at | timestamptz default now() | |

#### `audit_logs` (UI fixture: `audit_log`)
| column | type | notes |
| --- | --- | --- |
| id | uuid pk | |
| clinic_id | uuid not null → clinics | |
| actor_id | uuid → profiles | null for system |
| patient_id | uuid → patients on delete set null | |
| memory_id | uuid → memory_items on delete set null | |
| note_id | uuid → visit_notes on delete set null | |
| entity_type | text | 'patient','visit_note','memory_item','follow_up','chat','clinic','profile' |
| entity_id | uuid | |
| action | text not null | `patient.created`, `patient.updated`, `note.created`, `note.extracted`, `memory.approved`, `memory.rejected`, `memory.edited`, `memory.verified`, `memory.forgotten`, `memory.restored`, `memory.cited`, `follow_up.created`, `follow_up.completed`, `chat.answered`, `demo.reset`, `settings.updated`, `auth.login` … (UI filter labels: Created, Extracted, Approved, Edited, Verified, Forgotten, Restored, Cited in answer) |
| summary | text | human-readable details column |
| before_json, after_json | jsonb | |
| metadata | jsonb | |
| created_at | timestamptz default now() | |

#### `app_migrations` (tracking)
`name text primary key, applied_at timestamptz default now()`. Written by `scripts/apply-migrations.mjs`.

### 7.4 Indexes

- `profiles(clinic_id)`
- `patients(clinic_id, full_name)`, unique `(clinic_id, patient_code)`, trigram `patients.full_name gin_trgm_ops`
- `visit_notes(patient_id, visit_at desc)`, `visit_notes(clinic_id, extraction_status)`
- `memory_items(patient_id, status, category)`, `memory_items(clinic_id, status)`, GIN `memory_items(search_tsv)`, trigram `memory_items.fact_text gin_trgm_ops`, optional HNSW/IVFFlat on `embedding`
- `memory_revisions(memory_id, created_at)`
- `follow_ups(clinic_id, status, due_date)`, `follow_ups(patient_id, status)`
- `chat_sessions(patient_id, created_at desc)`, `chat_messages(session_id, created_at)`
- `audit_logs(clinic_id, created_at desc)`, `audit_logs(patient_id, created_at desc)`

### 7.5 Helper functions (SECURITY DEFINER, `set search_path = public`)

```sql
create or replace function public.current_clinic_id()
returns uuid language sql stable security definer set search_path = public as $$
  select clinic_id from public.profiles where id = auth.uid()
$$;

create or replace function public.current_app_role()
returns text language sql stable security definer set search_path = public as $$
  select role::text from public.profiles where id = auth.uid()
$$;
```
Using SECURITY DEFINER avoids recursive RLS on `profiles`. Revoke execute from `anon` where sensible; grant to `authenticated`.

### 7.6 RLS policies (enable RLS on **every** public table)

| table | select | insert | update | delete |
| --- | --- | --- | --- | --- |
| clinics | `id = current_clinic_id()` | none for clients (created by onboarding via service role / RPC) | `id = current_clinic_id() and current_app_role() = 'admin'` (doctors may edit clinic settings if the UI allows; default admin only) | none |
| profiles | `id = auth.uid() or clinic_id = current_clinic_id()` | via trigger only | `id = auth.uid()` (own profile); admin may update `role`/`is_active` of same-clinic profiles | none |
| patients | `clinic_id = current_clinic_id()` | `clinic_id = current_clinic_id()` | `clinic_id = current_clinic_id()` | none (archive instead) |
| visit_notes | clinic match | clinic match and `author_id = auth.uid()` | clinic match | none |
| memory_items | clinic match | clinic match | clinic match | none (forget instead) |
| memory_revisions | clinic match | clinic match | none | none |
| follow_ups | clinic match | clinic match | clinic match | none |
| chat_sessions | clinic match | clinic match | clinic match | clinic match (optional) |
| chat_messages | clinic match | clinic match | none | none |
| audit_logs | clinic match | clinic match with `actor_id = auth.uid()` (or via SECURITY DEFINER `log_audit`) | none (append-only) | none |
| app_migrations | no client access | — | — | — |

"clinic match" = `clinic_id = public.current_clinic_id()`. Always add both `using` and `with check` for insert/update.

**Onboarding RPC (optional):** `public.create_clinic_for_current_user(p_name text, p_full_name text, p_role text)` SECURITY DEFINER that creates the clinic, attaches it to the caller's profile and sets `onboarded_at`. Alternative: server route using the service-role admin client.

**Service role:** bypasses RLS. Use only in `src/lib/supabase/admin.js` for seed, demo reset and onboarding; always filter by the caller's clinic explicitly.

---

## 8. Migration workflow

1. Write SQL files in `supabase/migrations/`, numbered in order (`0001_*.sql`, `0002_*.sql`, …). Migrations are **idempotent where practical** (`if not exists`, `drop policy if exists`).
2. Create `scripts/apply-migrations.mjs` (Node, no extra deps) that:
   - reads `.env` (and `.env.local` overrides) itself, without printing values;
   - ensures `app_migrations` exists;
   - for each file not yet recorded, sends the SQL to
     `POST https://api.supabase.com/v1/projects/nueqjrpnxdlcggygmjhy/database/query`
     with headers `Authorization: Bearer <SUPABASE_ACCESS_TOKEN>` and `Content-Type: application/json`, body `{ "query": "<sql>" }`;
   - wraps each file in `begin; ... insert into app_migrations(name) values ('<file>'); commit;` so a failure rolls back;
   - prints only file names and success/failure (never tokens);
   - supports `--dry-run` and `--status`.
3. Add npm scripts: `"db:migrate": "node scripts/apply-migrations.mjs"`, `"db:seed": "node scripts/seed-demo.mjs"`.
4. Verify after applying with a read-only query (`"read_only": true`) listing `public` tables, columns, indexes and `pg_policies`.
5. Never edit an applied migration; add a new numbered file.

PowerShell note: run scripts with `node scripts/apply-migrations.mjs`. Python is not installed.

---

## 9. Auth, onboarding & route guards

- **Sign up (`/signup`):** full name, role (Doctor / Nurse / Clinic Admin), work email, clinic name, password, confirm password. `supabase.auth.signUp({ email, password, options: { data: { full_name, role, clinic_name }, emailRedirectTo } })`. Then go to `/onboarding` (or show "check your email" if confirmation is enabled).
- **Sign in (`/login`):** `signInWithPassword`; redirect to `next` param or `/dashboard`; if `onboarded_at` is null → `/onboarding`.
- **Forgot password (`/forgot-password`):** `resetPasswordForEmail(email, { redirectTo: APP_URL + '/auth/callback?next=/reset-password' })`. Always show a neutral success message.
- **Callback (`/auth/callback`):** exchanges `code` for a session (`exchangeCodeForSession`) and redirects to `next`.
- **Reset password (`/reset-password`):** `updateUser({ password })` for the recovery session.
- **Sign out:** `POST /auth/signout` → `signOut()` → `/login`. Wire the existing sign-out control in the top bar / settings.
- **Onboarding (`/onboarding`):** confirm profile + clinic, save memory preferences into `clinics.settings`, optional **"Load sample demo patients"**, set `onboarded_at`, go to `/dashboard`.
- **Proxy guards (`src/proxy.js`):** keep cookie refresh logic. After `getClaims()`:
  - unauthenticated + protected route (`(app)` routes, `/onboarding`) → redirect `/login?next=<path>`;
  - authenticated + `/login` or `/signup` → redirect `/dashboard`;
  - `/`, `/access-denied`, `/auth/*`, `/api/*` are not redirected by the proxy (API routes return 401 JSON themselves).
  - Onboarding/role checks that need DB reads happen in server layouts/pages (`requireProfile()`), not with heavy queries in the proxy.
- **`/access-denied`:** shown when a signed-in user lacks permission (e.g. non-admin opening admin-only clinic actions) or has no clinic.
- **Server helper:** `getCurrentProfile()` returns `{ user, profile, clinic }`; `requireProfile()` redirects to `/login` or `/onboarding`.

---

## 10. API routes & data flow

Conventions: JSON in/out; errors `{ error: { code, message } }`; 401 unauthenticated, 403 forbidden/other clinic, 404 not found, 422 validation. All handlers use the cookie server client (RLS enforced) unless noted. Every mutation writes an `audit_logs` row through `logAudit()`. Pages may also use Server Actions that call the same `src/lib/db/*` functions.

### 10.1 Auth & onboarding (Phase 1)
| method & path | body / query | result |
| --- | --- | --- |
| Server actions or browser client for login/signup/forgot/reset | — | Supabase Auth directly from client components or actions |
| `GET /auth/callback` | `code`, `next` | session cookie, redirect |
| `POST /auth/signout` | — | clears session, redirect `/login` |
| `POST /api/onboarding` | `{ full_name, role, clinic_name, settings, load_samples }` | creates/updates clinic + profile, optional seed, `{ redirect: "/dashboard" }` |
| `GET /api/me` | — | `{ user, profile, clinic }` |

### 10.2 Patients & clinic (Phase 2)
| method & path | purpose |
| --- | --- |
| `GET /api/patients?query=&page=` | list clinic patients with counts (memory, review, follow-ups, last visit) |
| `POST /api/patients` | create patient (auto `patient_code`) |
| `GET /api/patients/[id]` | patient + overview summary (allergies, meds, decisions, open follow-ups) |
| `PATCH /api/patients/[id]` | edit patient |
| `GET /api/dashboard` | KPIs, review queue, upcoming follow-ups, recent activity (or query directly in the server page) |
| `GET/PATCH /api/settings/profile` | own profile |
| `GET/PATCH /api/settings/clinic` | clinic details + memory settings; `GET` staff list from `profiles` |

### 10.3 Visit notes & extraction (Phase 3)
| method & path | purpose |
| --- | --- |
| `GET /api/patients/[id]/notes` | notes list with status and extracted counts |
| `POST /api/patients/[id]/notes` | create note `{ title, note_type, visit_at, raw_text, extract: boolean }`; if `extract`, run extraction (explicit action only) |
| `GET /api/notes/[noteId]` | note detail + extracted facts |
| `PATCH /api/notes/[noteId]` | edit draft note |
| `POST /api/notes/[noteId]/extract` | **explicit** AI extraction → stores `extracted_json`, status `pending_review` |
| `GET /api/notes/[noteId]/review` | draft facts + conflict detection against existing active memory |
| `POST /api/notes/[noteId]/review` | `{ decisions: [{ index, action: 'approve'|'edit'|'reject', fact_text?, category?, resolution?: 'keep_existing'|'replace'|'keep_both' }] }` → creates `memory_items` (active), `follow_ups`, `memory_revisions`, `audit_logs`; note → `approved` |

### 10.4 Memory, timeline, copilot (Phase 4)
| method & path | purpose |
| --- | --- |
| `GET /api/patients/[id]/memory?category=&status=&q=` | Memory Panel list + category counts |
| `POST /api/patients/[id]/memory` | manually add memory item |
| `GET /api/memory/[memoryId]` | detail: source quote, revisions, "used in" answers |
| `PATCH /api/memory/[memoryId]` | edit `{ fact_text, category, title, reason }` → revision + audit |
| `POST /api/memory/[memoryId]/verify` | mark verified |
| `POST /api/memory/[memoryId]/forget` | `{ reason }` (required) → `status='forgotten'` |
| `POST /api/memory/[memoryId]/restore` | forgotten → active |
| `GET /api/patients/[id]/timeline` | chronological notes, decisions, memory changes, follow-ups, chats |
| `GET /api/patients/[id]/chat/sessions` | saved sessions |
| `POST /api/patients/[id]/chat/sessions` | create session `{ title, session_label }` |
| `GET /api/chat/sessions/[sessionId]` | session + messages |
| `POST /api/chat/sessions/[sessionId]/end` | set `ended_at` |
| `POST /api/patients/[id]/chat` | `{ session_id?, question }` → **memory-first** answer `{ session_id, answer_parts, citations, retrieved: [...] }` |

### 10.5 Follow-ups, search, audit, demo, architecture (Phase 5)
| method & path | purpose |
| --- | --- |
| `GET /api/follow-ups?status=&owner=&range=` | clinic-wide follow-ups + KPIs |
| `GET /api/patients/[id]/follow-ups` | patient follow-ups |
| `POST /api/patients/[id]/follow-ups` | create |
| `PATCH /api/follow-ups/[id]` | edit / complete / cancel / reassign |
| `GET /api/search?q=&category=&patient_id=` | global memory search grouped by patient, highlights |
| `GET /api/audit?patient_id=&actor_id=&action=&range=&page=` | audit trail |
| `POST /api/demo/reset` | reset demo patient to pre-Session-A state (service role, own clinic only) |
| `POST /api/demo/session-a` | save Session A note + approved memory (uses stored extraction by default; `{ live: true }` runs AI) |
| `POST /api/demo/session-b` | ask recall question in a new session → cited answer |
| `GET /api/architecture/status` | live checks: DB reachable, table counts, RLS enabled, AI configured (boolean only), token usage totals |

---

## 11. AI pipelines

### 11.1 Structured memory extraction (Phase 3)

Trigger: explicit user action only. Input: note `raw_text` (+ note type, patient first name optional). Output validated by zod:

```js
// src/lib/ai/extract.js (shape)
const ExtractedFact = z.object({
  category: z.enum(["allergy", "medication", "decision", "reason", "follow_up", "context", "owner", "preference", "other"]),
  title: z.string().max(120),
  fact_text: z.string().max(300),
  source_quote: z.string().max(300),   // exact substring of the note
  confidence: z.number().min(0).max(1),
  owner_name: z.string().nullable(),
  due_in_days: z.number().int().nullable(),
  due_date: z.string().nullable(),      // ISO date if stated
});
const ExtractionResult = z.object({ facts: z.array(ExtractedFact).max(15) });
```

System prompt (short): *"You extract structured clinical memory from a visit note. Return only facts explicitly stated in the note. Categories: allergy, medication, decision, reason, follow_up, context, owner. source_quote must be copied verbatim from the note. Do not infer or invent."*

Post-processing:
- verify `source_quote` occurs in the note (fallback: fuzzy match) → used for highlights (`segments`);
- **conflict detection:** compare with active memory of the same category (e.g. existing "No known drug allergies" vs incoming "Allergic to Penicillin") → mark conflict for the reviewer;
- store in `visit_notes.extracted_json`, status `pending_review`, record token usage; audit `note.extracted`.

Review approval:
- approved/edited facts → `memory_items` with `status='active'`, `verified=true`, `verified_by`, next `cite_no`;
- `follow_up` facts also create `follow_ups` rows (owner resolved by staff name match, else `owner_name`; due date from `due_date` or `visit_at + due_in_days`);
- replaced existing items → `superseded`;
- write `memory_revisions` (`extracted`, `approved`) and `audit_logs`;
- if clinic setting `require_review = false`, facts may be saved active directly but still logged.

### 11.2 Memory-first copilot (Phase 4)

```
question
  → retrieve active memory_items for this patient (clinic-scoped)
      1. structured: all active allergies + current medications (always included, safety)
      2. keyword: full-text search_tsv / ILIKE / pg_trgm on question terms
      3. optional: vector similarity only if 1+2 return < 2 items and embeddings exist
      → rank, dedupe, cap at 12
  → if none relevant: answer "No recorded memory answers this question." WITHOUT calling OpenAI (or with a minimal call)
  → build compact context: [M1] (Decision) Switched from Amoxicillin to Azithromycin…  (source: Session A, Dec 12)
  → gpt-4o-mini, maxOutputTokens ≤ 350, structured output:
      { answer: string (with [M#] markers), cited: ["M1","M2"], insufficient_memory: boolean }
  → validate cited IDs ⊆ retrieved IDs (drop unknown citations)
  → convert markers into answer_parts chips; store chat_messages with citations; audit memory.cited
  → UI: chips link to /patients/[id]/memory/[memoryId] and show the source note
```

System prompt (short): *"You are a clinic memory copilot. Answer only using the MEMORY list. Cite every fact with its [M#] id. If the memory does not contain the answer, say it is not recorded. Do not give new medical advice."*

The response also returns the **retrieved memory cards** so the chat page can show "Retrieved memory" like the Stitch design.

### 11.3 Highlight segments

For note views, build `segments` by locating each fact's `source_quote` in `raw_text` and wrapping it as `{ mark: category, text }`.

---

## 12. Exact 30-route map

All routes exist today as static UI. "Source" = data after implementation.

| # | Route | File | Data source | Key actions | Phase |
| --- | --- | --- | --- | --- | --- |
| 1 | `/` | `src/app/(marketing)/page.js` | static; optional signed-in check for CTA | links to `/login`, `/signup`, `/demo` | 5 |
| 2 | `/login` | `src/app/(auth)/login/page.js` | Supabase Auth | sign in, error messages, redirect | 1 |
| 3 | `/signup` | `src/app/(auth)/signup/page.js` | Supabase Auth + profiles trigger | create account, validation | 1 |
| 4 | `/forgot-password` | `src/app/(auth)/forgot-password/page.js` | Supabase Auth | send reset email | 1 |
| 5 | `/reset-password` | `src/app/(auth)/reset-password/page.js` | Supabase Auth recovery session | set new password | 1 |
| 6 | `/onboarding` | `src/app/(auth)/onboarding/page.js` | `profiles`, `clinics` | save profile/clinic/memory settings, load sample patients, finish | 1 |
| 7 | `/access-denied` | `src/app/access-denied/page.js` | session/profile | explain, link back | 1 |
| 8 | `/dashboard` | `src/app/(app)/dashboard/page.js` | `patients`, `memory_items`, `visit_notes`, `follow_ups`, `audit_logs` | KPIs, review queue → review page, upcoming follow-ups | 2 |
| 9 | `/patients` | `src/app/(app)/patients/page.js` | `patients` + counts | search/filter, open patient, add | 2 |
| 10 | `/patients/new` | `src/app/(app)/patients/new/page.js` | `patients` | create patient | 2 |
| 11 | `/patients/[id]` | `src/app/(app)/patients/[id]/page.js` | `patients`, `memory_items`, `visit_notes`, `follow_ups`, `chat_sessions` | overview, allergy banner, tabs | 2 |
| 12 | `/patients/[id]/edit` | `src/app/(app)/patients/[id]/edit/page.js` | `patients` | update patient | 2 |
| 13 | `/patients/[id]/notes` | `.../notes/page.js` | `visit_notes` | list, filter, new note | 3 |
| 14 | `/patients/[id]/notes/new` | `.../notes/new/page.js` | `visit_notes` | save draft, save & extract | 3 |
| 15 | `/patients/[id]/notes/[noteId]` | `.../notes/[noteId]/page.js` | `visit_notes`, `memory_items` | view highlights, go to review, extract | 3 |
| 16 | `/patients/[id]/notes/[noteId]/review` | `.../review/page.js` | `visit_notes.extracted_json`, `memory_items` | approve/edit/reject, resolve conflicts, save to memory | 3 |
| 17 | `/patients/[id]/memory` | `.../memory/page.js` | `memory_items` | filter by category/status, search, add | 4 |
| 18 | `/patients/[id]/memory/[memoryId]` | `.../memory/[memoryId]/page.js` | `memory_items`, `memory_revisions`, `chat_messages` | edit, verify, forget (reason), restore | 4 |
| 19 | `/patients/[id]/timeline` | `.../timeline/page.js` | notes, memory, revisions, follow-ups, chats | chronological view | 4 |
| 20 | `/patients/[id]/chat` | `.../chat/page.js` | `chat_sessions`, `chat_messages`, `memory_items` | ask question, new/end session, citations | 4 |
| 21 | `/patients/[id]/chat/[sessionId]` | `.../chat/[sessionId]/page.js` | `chat_sessions`, `chat_messages` | view saved session with citations | 4 |
| 22 | `/patients/[id]/follow-ups` | `.../follow-ups/page.js` | `follow_ups` | complete, edit, add | 5 |
| 23 | `/follow-ups` | `src/app/(app)/follow-ups/page.js` | `follow_ups` + `patients` + `profiles` | clinic KPIs, filters, complete | 5 |
| 24 | `/search` | `src/app/(app)/search/page.js` | `memory_items`, `patients`, `visit_notes` | global search | 5 |
| 25 | `/audit` | `src/app/(app)/audit/page.js` | `audit_logs` | filter by patient/staff/action/date | 5 |
| 26 | `/demo` | `src/app/(app)/demo/page.js` | demo endpoints | reset, run Session A, end session, run Session B, results | 5 |
| 27 | `/architecture` | `src/app/(app)/architecture/page.js` | `/api/architecture/status` | live status of loop & data model | 5 |
| 28 | `/settings/profile` | `src/app/(app)/settings/profile/page.js` | `profiles` | update profile, sign out | 2 |
| 29 | `/settings/clinic` | `src/app/(app)/settings/clinic/page.js` | `clinics`, `profiles` | update clinic & memory settings, staff list | 2 |
| 30 | not-found | `src/app/not-found.js` | — | friendly 404 | 5 |

Supporting routes added during implementation (not counted above): `/auth/callback`, `/auth/signout`, `/api/**`.

---

## 13. UI preservation rules

- The UI is finished and approved. **Keep layout, spacing, colors, typography, icons, responsive behavior (desktop sidebar, tablet collapsed, mobile dock) and React Bits animations.**
- Wire behavior by turning static components into props-driven ones: pages fetch data on the server and pass **view-models shaped like the existing `src/data` objects** (same field names such as `tone`, `statusTone`, `segments`, `cite`) so presentational markup stays unchanged.
- Convert `<Button href>` submit stand-ins into real submit buttons **without changing classes**. Add small client components (`"use client"`) for forms, toggles, chat input.
- Add loading, empty, error and success states using existing tokens (`text-danger`, `bg-warning-container`, etc.). Keep empty states visually consistent.
- Do not add new UI libraries. Do not rename or delete React Bits files.
- Keep the medical disclaimer footer.

---

## 14. Seed & demo data

`scripts/seed-demo.mjs` (service role, server-only) creates idempotently:

- **Demo clinic:** "Dhanmondi Community Clinic" (`is_demo = true`).
- **Demo staff** (Supabase Auth admin `createUser`, email confirmed). Passwords come from env or a CLI flag; never commit them. Suggested emails: `karim.ahmed@dhakaclinic.org` (doctor), `sadia.islam@dhakaclinic.org` (nurse), `tanvir@dhakaclinic.org` (admin).
- **Patients:** Ayesha Rahman `P-0012`, Rafiq Hasan `P-0013`, Nusrat Jahan `P-0014`, Imran Chowdhury `P-0015` — copied from `src/data/patients.js`.
- **Clinical content** from `src/data/clinical.js`: notes (Session A consultation, Dec 15 handoff…), memory items with `cite_no`, revisions, follow-ups, chat sessions (Session A / Session B), audit rows.
- For the **Session A → Session B demo**, keep a "pre-demo" baseline for Ayesha that `/api/demo/reset` restores: patient exists, Session A note **not yet saved**, no Session A memory, no Session B chat. Reset deletes only rows marked `is_demo` for that patient.

Phase 1 seeds clinic + staff (+ patients optional). Later phases extend the seed with their entities.

---

## 15. 5-phase implementation roadmap

Strict dependency order. Each phase ≈ 20% and ends with `npm run build` passing.

### Phase 1 (0–20%) — Database, auth, onboarding, guards, seed
- Migrations `supabase/migrations/*.sql`: extensions (`pg_trgm`), helpers, clinics, profiles alteration + `nurse` role + new `handle_new_user`, patients, visit_notes, memory_items, memory_revisions, follow_ups, chat_sessions, chat_messages, audit_logs, indexes, RLS. Apply with `scripts/apply-migrations.mjs` and verify.
- `src/lib/supabase/admin.js`, `src/lib/auth/session.js`.
- Route guards in `src/proxy.js`.
- Wire `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/onboarding`, `/access-denied`; add `/auth/callback`, `/auth/signout`; `POST /api/onboarding`, `GET /api/me`.
- Signed-in shell shows real user name/role; sign out works.
- `scripts/seed-demo.mjs` for demo clinic + staff (+ patients).
- **Exit:** migrations applied & verified; sign up → onboarding → dashboard works; signed-out access to protected routes redirects to login; build passes.

### Phase 2 (20–40%) — Patients, dashboard, settings
- `logAudit()` helper.
- Patient CRUD + view-model mappers; patient code generation.
- `/dashboard`, `/patients`, `/patients/new`, `/patients/[id]`, `/patients/[id]/edit`, `/settings/profile`, `/settings/clinic` read/write real data.
- Seed patients if not seeded.
- **Exit:** create/edit/list/view patients persisted in Supabase; dashboard KPIs real; settings save; audit rows for patient changes; build passes.

### Phase 3 (40–60%) — Visit notes & AI extraction with review
- `npm install ai @ai-sdk/openai zod`.
- `src/lib/ai/openai.js`, `src/lib/ai/extract.js` with budget guardrails.
- Notes CRUD, explicit extraction, review/approval → `memory_items`, `follow_ups`, `memory_revisions`, `audit_logs`.
- `/patients/[id]/notes`, `/patients/[id]/notes/new`, `/patients/[id]/notes/[noteId]`, `/patients/[id]/notes/[noteId]/review`.
- **Exit:** writing a note → extracting → reviewing → approving creates active memory; no AI calls on render; build passes.

### Phase 4 (60–80%) — Memory Panel, timeline, memory-first copilot
- Memory list/detail, edit, verify, forget with reason, restore; revisions + audit.
- Timeline aggregation.
- `src/lib/ai/retrieve.js`, `src/lib/ai/copilot.js`; chat sessions/messages, citations.
- `/patients/[id]/memory`, `/patients/[id]/memory/[memoryId]`, `/patients/[id]/timeline`, `/patients/[id]/chat`, `/patients/[id]/chat/[sessionId]`.
- **Exit:** forgotten items are no longer retrieved; answers cite memory with clickable links; saved sessions reopen; build passes.

### Phase 5 (80–100%) — Follow-ups, search, audit, demo, polish
- `/follow-ups`, `/patients/[id]/follow-ups`, `/search`, `/audit`.
- Interactive `/demo` Session A → Session B with reset.
- `/architecture` live status; landing `/` and `not-found.js` polish.
- Full end-to-end verification, lint, clean `npm run build`.

---

## 16. Definition of done & verification

For every phase:
1. Scope of the phase implemented; later phases untouched except shared helpers.
2. `npm run lint` and `npm run build` succeed.
3. Migrations (if any) applied and verified by read-only queries (tables, columns, RLS enabled, policies).
4. Manual smoke test of the phase's routes while signed in as demo doctor and demo nurse.
5. No secret values printed or committed.
6. UI visually unchanged apart from real data and functional states.
7. Update **Phase status** below.

End-to-end acceptance (after Phase 5):
- Session A: save Ayesha's note → extract → approve → memory saved.
- End session / sign in as Nurse Sadia.
- Session B: ask "Why was Ayesha's antibiotic changed?" → answer cites Decision + Penicillin allergy with links.
- Forget the allergy with a reason → ask again → allergy no longer cited; audit log shows forget and citations.

---

## 17. Phase status

| Phase | Scope | Status |
| --- | --- | --- |
| 0 | Architecture, Cursor rules & skills | Done (blueprint created) |
| 1 | DB schema & RLS, auth, onboarding, guards, seed | Done. Migrations `0001`–`0006` applied (11 tables, RLS on all, 27 policies); Supabase Auth wired into `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/onboarding`, `/access-denied`; `/auth/callback`, `/auth/signout`, `POST /api/onboarding`, `GET /api/me`; proxy guards; `scripts/seed-demo.mjs`. Note: the project has "Confirm email" on with the built-in mailer (2 emails/hour), so new self-signups can hit the rate limit; see Phase 1 notes below. |
| 2 | Patients, dashboard, settings, audit helper | Done. Migration `0007` applied (`profiles.phone`/`preferences`, `patient_summaries` view, `next_patient_code()`). `logAudit()`, patient/dashboard/settings data layers, API routes (`/api/patients`, `/api/patients/[id]`, `/api/dashboard`, `/api/settings/profile`, `/api/settings/clinic`), live `/dashboard`, `/patients`, `/patients/new`, `/patients/[id]`, `/patients/[id]/edit`, `/settings/profile`, `/settings/clinic`, and default 4-patient + baseline memory seed. `lint`, `build`, and UI/audit smoke tests passed. |
| 3 | Visit notes, AI extraction, review | Done. Migration `0008` applied (`approve_note_review()` RPC, `patient_summaries.review_count` counts pending note facts). AI SDK (`ai`, `@ai-sdk/openai`, `zod`) with `src/lib/ai/openai.js`, `extract.js`, `extraction-core.mjs`; `src/lib/db/notes.js`; API routes per 10.3; live `/patients/[id]/notes`, `/notes/new` (+ `?edit=`), `/notes/[noteId]`, `/notes/[noteId]/review`; dashboard review queue reads pending note facts. `lint`, `build`, `npm run test:extraction` (8 tests) and a 42-check API smoke + UI review smoke passed with **0 OpenAI calls** (fixture extraction). |
| 4 | Memory panel, timeline, copilot chat | Done. Migration `0009` applied (`match_patient_memory()` keyword RPC over `search_tsv` / ILIKE / `pg_trgm` on active items only, GIN index on `chat_messages.citations`). `src/lib/ai/retrieve.js`, `copilot.js`, `copilot-core.mjs`, `chat-flow.mjs`; `src/lib/db/memory.js`, `chat.js`, `timeline.js`; API routes per 10.4; live `/patients/[id]/memory` (+ `?add=1`, filters), `/memory/[memoryId]` (+ `?mode=edit|forget|verify|restore`), `/timeline` (+ `?changes=0`), `/chat` (+ `?session=`, `?new=1`), `/chat/[sessionId]`. `lint`, `build` and a 48-check smoke test (retrieval, citation validation, persistence, reuse, forget exclusion, session reopen, page renders) passed with **0 OpenAI calls** (stubbed answerer). |
| 5 | Follow-ups, search, audit, demo, polish | Done. Migration `0010` applied (`search_clinic_memory()` keyword/FTS/trigram RPC over active items, `clinic_status()` clinic-scoped counts + RLS + token totals). `src/lib/db/follow-ups.js`, `search.js`, `audit-log.js`, `demo.js`, `architecture.js`; `src/lib/seed/demo-session.mjs` (stored Session A extraction + deterministic answerer), `demo-history.mjs`; API routes `GET /api/follow-ups`, `PATCH /api/follow-ups/[id]`, `GET/POST /api/patients/[id]/follow-ups`, `GET /api/search`, `GET /api/audit` (+ `format=csv`), `POST /api/demo/reset`, `/api/demo/session-a`, `/api/demo/session-b`, `GET /api/architecture/status`; live `/follow-ups`, `/patients/[id]/follow-ups`, `/search`, `/audit`, `/demo`, `/architecture`; sign-in-aware landing CTAs and mobile menu; 404 home link; seed adds reviewed history, memory and follow-ups. `lint`, `build`, a 68-check E2E smoke (section 16 flow, follow-ups, search, audit, status, all 30 routes) and a 60-check desktop/mobile overflow check passed with **0 OpenAI calls**. |

### Phase 1 notes

- **Migrations:** `npm run db:migrate` (`--status`, `--dry-run`). Re-running every file was verified idempotent. `scripts/db-query.mjs "<sql>"` runs read-only verification queries.
- **Seed:** `npm run db:seed -- --with-patients` creates the demo clinic, three staff and four sample patients. Staff password comes from `DEMO_STAFF_PASSWORD` in `.env` (never printed).
- **Onboarding attach rule:** a clinic name that matches the shared demo clinic attaches the user to it; any other name creates a new clinic. Joining a real existing clinic needs an invite flow (not built).
- **Profile guard:** a trigger blocks clients from changing `clinic_id`; only a same-clinic admin may change `role`, `is_active` or `onboarded_at`.
- **Email confirmation:** the Supabase project has "Confirm email" on and uses the built-in mailer (about 2 emails/hour, and it rejects addresses it cannot validate). For a live demo, either disable "Confirm email" (Authentication, Providers, Email) or configure custom SMTP.

### Phase 2 notes

- **Migration `0007`:** adds `profiles.phone` and `profiles.preferences`, the `security_invoker` view `public.patient_summaries` (patient rows + memory/review/allergy/medication/follow-up counts & last visit), and `public.next_patient_code()` (`P-0001…`).
- **Seed:** `npm run db:seed` now seeds the 4 sample patients (`P-0012`–`P-0015`) and baseline known allergies/medications by default (pass `--no-patients` to skip).
- **Sample-tab bridge:** `getPatient()` accepts either a UUID or legacy demo slug (`ayesha-rahman`, etc.). Later-phase tabs render static sample content only for demo patients with a `sampleKey` and show an empty-state card for all other patients.
- **Next.js 16 Cache Components:** `getCurrentProfile()` calls `await io()` before session/time reads so `partialPrefetching` does not trip `Date.now()` prerender errors.

### Phase 3 notes

- **AI SDK v7 API:** `generateText({ output: Output.object({ schema }) })` (`generateObject` is deprecated); result in `result.output`, usage in `result.usage.inputTokens/outputTokens`. Calls use `maxOutputTokens: 900`, `maxRetries: 1`, `temperature: 0`, and notes are truncated to 6,000 characters.
- **Two schemas:** `ModelExtractionResult` (sent to the model, no length limits, for strict-mode compatibility) and `ExtractionResult` (limits). `normalizeExtraction()` validates and clamps every fact, maps unknown categories to `other`, dedupes, caps at 15 facts, and verifies `source_quote` against the note text (`quote_verified`). Only verified quotes are highlighted or stored as `source_quote`.
- **Only explicit calls:** extraction runs only from `POST /api/notes/[id]/extract` or `POST /api/patients/[id]/notes` with `extract: true` (the "Save and extract memory", "Extract memory" and "Re-extract" buttons). `extracted_json.text_hash` (sha256 of the truncated text) lets an unchanged note reuse its stored result without a model call. Editing the text resets the note to `draft`. A note stays `extracting` for at most 2 minutes, which guards against double clicks.
- **Review:** decisions go through `planReview()`, then the `approve_note_review()` RPC (security invoker, so RLS applies). It writes everything in one transaction: `memory_items` (active, verified, cite_no via trigger), `memory_revisions` (`extracted`/`approved`/`superseded`), `follow_ups` (owner matched to clinic staff by name, due date = visit + `due_in_days`), `audit_logs`. It refuses a second approval. Conflicts are re-checked against current active memory at review time. Resolutions: `keep_existing` (nothing saved), `replace` (old item superseded), `keep_both`.
- **Not implemented:** `clinics.settings.require_review = false` (auto-approve) is ignored, so a human review is always required. The static sample note pages for demo slugs were replaced by real data, and demo patients show their real (initially empty) notes.
- **Tests:** `npm run test:extraction` tests the parser, schema, quote check, conflicts and review plan with fixtures (`src/lib/ai/fixtures.mjs`). It never calls OpenAI.

### Phase 4 notes

- **Retrieval (`retrieveMemory`)** runs before every answer and only reads `status = 'active'` items scoped to the clinic and patient, so forgotten, superseded and pending items are never retrieved. It always includes active allergies and medications, then adds question-intent categories (for example "why" pulls decisions and reasons) and keyword hits from `match_patient_memory()`. The result is capped at 12 items, labelled `[M#]` by `cite_no`, and safety items are kept when the cap applies.
- **Embeddings** are not enabled (no pgvector column). `retrieveMemory` accepts an optional `embedFallback`, used only when fewer than 2 keyword/intent hits are found; nothing passes one today.
- **Copilot:** `gpt-4o-mini` with `Output.object({ answer, cited, insufficient_memory })`, `maxOutputTokens: 350`, `maxRetries: 1`, `temperature: 0`, plus the last 4 messages as history.
  - Markers that were not retrieved are dropped.
  - If retrieval finds nothing relevant, the answer is "No recorded memory answers this question." and no model call is made.
  - An identical question in the same session reuses the saved answer, as long as every item it cited is still active.
  - The model is called only from `POST /api/patients/[id]/chat`. Pages never call it.
- **Persistence:** each question saves a user message and an assistant message (`answer_parts`, `citations`, `retrieved_memory_ids`, `retrieved_count`, model, tokens). Audit rows are `memory.cited` (one per citation) and `chat.answered`. The first question creates the session, and an ended session refuses new questions (409).
- **Memory changes:** add, edit (reason required), verify, forget (reason required; sets `forgotten_at`/`by`/`reason`) and restore each write `memory_revisions` and `audit_logs`. Status changes are conditional updates, so a concurrent change returns 409.
- **UI:** the static sample memory, timeline and chat content was replaced by real data for every patient. "New session" opens an empty workspace (`?new=1`); the session row is created on the first question. The top-bar "Show memory changes" checkbox toggles `?changes=0`.

### Phase 5 notes

- **Follow-ups:** status is derived from `due_date` in the clinic time zone: overdue, due today, due within 7 days, scheduled, completed or cancelled. `/follow-ups` shows four KPI cards (due today, due this week, overdue, completed this week) that link to their filters, plus status/owner/due filters. Complete, reopen, cancel and edit/reassign go through `PATCH /api/follow-ups/[id]`, which uses an optimistic `updated_at` check (409 on conflict). Each writes `follow_up.*` audit rows with before/after values.
- **Search:** `search_clinic_memory()` (security invoker) matches active memory by FTS prefix, phrase ILIKE, or per-term ILIKE / `word_similarity >= 0.5`, so typos still match. Notes and patients are matched by ILIKE. Results are grouped by patient with `<mark>` highlights (typo matches highlight words that share a 5-letter prefix) and link to the memory item and source note. Forgotten and superseded items are never returned. No AI.
- **Audit:** `/audit` filters by patient, staff member, action group and date range (24h / 7d / 30d default / all), 25 rows per page. "Export CSV" downloads the filtered rows (up to 5,000) from `GET /api/audit?format=csv`. Cells that start with `= + - @` are prefixed with `'` to prevent spreadsheet formula injection.
- **Demo (`/demo`):**
  - Reset uses the service role, but only on the caller's clinic, patient `P-0012` and `is_demo` rows. It deletes the demo notes, memory, follow-ups and chat sessions, restores the pre-demo baseline (Lisinopril + hypertension context) and logs `demo.reset`. It refuses to run if `P-0012` is a real patient.
  - Session A reuses the Phase 3 pipeline with a stored extractor (`model = stored-extraction`, null tokens). The pipeline is `createNote`, then `runNoteExtraction`, then `submitReview` (approve all, `replace` conflicts). Live AI runs only when the "Use live AI extraction" toggle is on.
  - Session B needs Session A to be ended and opens a new session, so no chat context is shared. `askCopilot` uses `deterministicAnswer`, which builds the sentence from the retrieved decision, reason and allergy items with real `[M#]` citations (`model = null`). Live AI is opt-in.
  - "As Nurse Sadia" labels the session and audit metadata with the nurse persona. The signed-in user still performs the action, because RLS requires `actor_id = auth.uid()`.
- **Architecture status:** `GET /api/architecture/status` returns database reachability and latency, per-table clinic row counts with RLS flags, an "all tables RLS" check, the migration count, AI configured as a boolean only, and token totals from stored usage. It never returns env values, keys, URLs or model names from env.
- **Landing:** nav and hero CTAs stream inside `<Suspense>` and fall back to the signed-out links. Signed-in users see "Open dashboard", or "Finish setup" before onboarding. The mobile menu button now opens a menu.
- **Seed:** `npm run db:seed` also adds reviewed notes, verified memory and follow-ups (including overdue and completed ones) for P-0013 to P-0015, at most once per note title. A fresh Ayesha gets the demo baseline. `--reset-demo` puts an existing Ayesha back to it.
- **Rebuild from empty:** migration `0000_base_profiles.sql` recreates the starter `user_role` enum and `profiles` table, so `npm run db:migrate` works on a wiped project (0000–0010).
- **Extended seed:** `src/lib/seed/demo-extra.mjs` adds 9 more clinics, each with an admin; 3 more Dhanmondi staff; patients P-0016 to P-0025 with reviewed notes and follow-ups; and 12 saved copilot sessions with cited answers (`model = null`, no AI calls). The seed also writes audit rows. Every table ends up with 10 to 15 or more rows, and Ayesha (P-0012) keeps her pre-demo baseline.
- **Left for later:** the "Invite staff" button on `/settings/clinic` is still static (no invite flow). Dev-only "uncached data" instant-navigation warnings remain on some Phase 2–4 pages that read `params` at the top of the page, such as `/patients/[id]`. They do not affect builds or behaviour; Phase 5 pages wrap their data in `<Suspense>`.