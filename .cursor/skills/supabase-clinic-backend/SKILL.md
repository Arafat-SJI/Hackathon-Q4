---
name: supabase-clinic-backend
description: Supabase schema, RLS, migrations via Management API, auth and data-access rules for Clinic Decision Memory. Use when creating migrations, writing database queries, auth flows, route guards, seeds, or backend APIs in this project.
---

# Supabase backend — Clinic Decision Memory

## Source of truth
ARCHITECTURE.md section 7 (schema & RLS), section 8 (migrations), section 9 (auth), section 10 (API contracts).

## Current database facts
- Project ref: nueqjrpnxdlcggygmjhy, Postgres 17.
- public.profiles already exists (empty) with enum user_role (admin, doctor, receptionist, lab, pharmacy, patient) and trigger on_auth_user_created -> public.handle_new_user(). Alter it; do not drop it blindly.
- pg_trgm and vector are available but not installed; pgcrypto is installed.

## Migrations
- Put SQL in supabase/migrations/NNNN_name.sql, in dependency order. Prefer idempotent statements (if not exists, drop policy if exists ... create policy ...).
- Apply with node scripts/apply-migrations.mjs, which posts SQL to
  POST https://api.supabase.com/v1/projects/nueqjrpnxdlcggygmjhy/database/query
  using SUPABASE_ACCESS_TOKEN read from .env. Wrap each file in a transaction and record it in app_migrations.
- Never edit a migration that was already applied; add a new numbered file.
- Verify with read-only queries ({ "read_only": true }): list public tables, columns, indexes, relrowsecurity, pg_policies.
- PowerShell on Windows; Python is not installed. Use Node scripts.

## Schema rules
- Every clinical table has clinic_id uuid not null references clinics(id).
- UUID primary keys; URLs use UUIDs. patients.patient_code (P-0012) and memory_items.cite_no (M1) are display identifiers.
- Memory is soft-deleted: forget sets status = 'forgotten' with reason; never hard-delete memory from the app.
- Only memory_items.status = 'active' is used by the copilot.
- Append-only audit_logs and memory_revisions (no update/delete policies).

## RLS
- Enable RLS on every public table.
- Use SECURITY DEFINER helpers public.current_clinic_id() and public.current_app_role() (set search_path = public) to avoid recursive policies on profiles.
- Policies: clinic_id = public.current_clinic_id() in both USING and WITH CHECK.
- Test policies logically: a user from clinic A must never read or write clinic B rows.

## Clients
- src/lib/supabase/client.js — browser client (anon key).
- src/lib/supabase/server.js — cookie server client (anon key + user session, RLS enforced). Default for pages and APIs.
- src/lib/supabase/admin.js — service role, server-only. Only for seed, demo reset, onboarding clinic creation. Always scope by clinic explicitly.
- Never expose SUPABASE_SERVICE_ROLE_KEY or SUPABASE_ACCESS_TOKEN to the browser or logs.

## Auth
- Supabase Auth email/password. Profile rows are created by the trigger; onboarding attaches clinic_id and sets onboarded_at.
- src/proxy.js refreshes sessions and redirects unauthenticated users from protected routes to /login?next=..., and signed-in users away from /login and /signup.
- Use supabase.auth.getClaims() / getUser() on the server; never trust getSession() alone for authorization.
- Password recovery uses /auth/callback to exchange the code.

## Audit
- Every mutation calls logAudit() from src/lib/audit.js with clinic_id, actor_id, patient_id, action, summary, before/after JSON.
