// Read-only SQL helper for verification.
// Usage: node scripts/db-query.mjs "select count(*) from public.patients"
import { loadEnv, requireEnv } from "./lib/env.mjs";
import { runSql } from "./lib/management-api.mjs";

loadEnv();
const token = requireEnv("SUPABASE_ACCESS_TOKEN");
const sql = process.argv.slice(2).join(" ").trim();
if (!sql) {
  console.error('Usage: node scripts/db-query.mjs "<read-only SQL>"');
  process.exit(1);
}

try {
  const rows = await runSql(token, sql, { readOnly: true });
  console.log(JSON.stringify(rows, null, 2));
} catch (error) {
  console.error(`Query failed: ${error.message}`);
  process.exit(1);
}
