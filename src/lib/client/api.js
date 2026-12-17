// Tiny fetch helper for client components calling our JSON route handlers.
// Resolves to { ok, status, data, error } and never throws.
export async function requestJson(url, { method = "GET", body } = {}) {
  try {
    const response = await fetch(url, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await response.json().catch(() => null);
    return {
      ok: response.ok,
      status: response.status,
      data,
      error: response.ok
        ? null
        : { message: data?.error?.message ?? "Something went wrong. Please try again.", fields: data?.error?.fields ?? {} },
    };
  } catch {
    return { ok: false, status: 0, data: null, error: { message: "Network error. Please try again.", fields: {} } };
  }
}
