// Applies pending SQL migrations from supabase/migrations through the Supabase
// Management API and records them in public.app_migrations.
//
// Usage:
//   node scripts/apply-migrations.mjs            apply pending migrations
//   node scripts/apply-migrations.mjs --status   show applied / pending
//   node scripts/apply-migrations.mjs --dry-run  show what would run (no writes)
//
// SUPABASE_ACCESS_TOKEN is read from .env and is never printed.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, loadEnv, requireEnv } from "./lib/env.mjs";
import { runSql, PROJECT_REF } from "./lib/management-api.mjs";

const args = new Set(process.argv.slice(2));
const STATUS = args.has("--status");
const DRY_RUN = args.has("--dry-run");

loadEnv();
const token = requireEnv("SUPABASE_ACCESS_TOKEN");

const migrationsDir = join(ROOT, "supabase", "migrations");
const files = readdirSync(migrationsDir)
  .filter((name) => /^\d{4}_.+\.sql$/.test(name))
  .sort();

async function appliedNames() {
  // Tracking table may not exist yet (first run).
  const exists = await runSql(
    token,
    "select to_regclass('public.app_migrations') is not null as ok",
    { readOnly: true },
  );
  if (!exists?.[0]?.ok) return new Set();
  const rows = await runSql(token, "select name from public.app_migrations", { readOnly: true });
  return new Set(rows.map((row) => row.name));
}

try {
  console.log(`Project: ${PROJECT_REF}`);
  const applied = await appliedNames();
  const pending = files.filter((name) => !applied.has(name));

  if (STATUS) {
    for (const name of files) console.log(`${applied.has(name) ? "applied " : "pending "} ${name}`);
    console.log(`${applied.size} applied, ${pending.length} pending.`);
    process.exit(0);
  }

  if (pending.length === 0) {
    console.log("Nothing to apply. Database is up to date.");
    process.exit(0);
  }

  if (DRY_RUN) {
    console.log("Dry run. Would apply:");
    for (const name of pending) console.log(`  ${name}`);
    process.exit(0);
  }

  await runSql(
    token,
    "create table if not exists public.app_migrations (name text primary key, applied_at timestamptz not null default now())",
  );

  for (const name of pending) {
    const sql = readFileSync(join(migrationsDir, name), "utf8");
    const safeName = name.replace(/'/g, "''");
    const wrapped = [
      "begin;",
      sql,
      `insert into public.app_migrations (name) values ('${safeName}') on conflict (name) do nothing;`,
      "commit;",
    ].join("\n");
    try {
      await runSql(token, wrapped);
      console.log(`ok      ${name}`);
    } catch (error) {
      console.error(`FAILED  ${name}`);
      console.error(`        ${error.message}`);
      console.error("Stopped. The failing migration was rolled back; fix it and re-run.");
      process.exit(1);
    }
  }
  console.log("Done.");
} catch (error) {
  console.error(`Migration run failed: ${error.message}`);
  process.exit(1);
}
