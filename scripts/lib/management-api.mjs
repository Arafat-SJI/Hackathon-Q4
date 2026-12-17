// Thin client for the Supabase Management API SQL endpoint.
// The access token is read from the environment and never printed.
export const PROJECT_REF = "nueqjrpnxdlcggygmjhy";
const ENDPOINT = `https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`;

export async function runSql(token, query, { readOnly = false } = {}) {
  const body = readOnly ? { query, read_only: true } : { query };
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "User-Agent": "clinic-decision-memory-scripts",
      },
      body: JSON.stringify(body),
    });
    const text = await response.text();
    if (response.status === 429 && attempt < 3) {
      await new Promise((r) => setTimeout(r, 1500 * attempt));
      continue;
    }
    let json;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = text;
    }
    if (!response.ok) {
      const message =
        (json && typeof json === "object" && (json.message || json.error)) || text || response.statusText;
      throw new Error(`HTTP ${response.status}: ${String(message).slice(0, 600)}`);
    }
    return json;
  }
  throw new Error("Management API did not respond.");
}
