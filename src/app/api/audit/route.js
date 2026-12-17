import { NextResponse } from "next/server";
import { getApiContext } from "@/lib/api/context";
import { serverError } from "@/lib/api/http";
import { auditCsv, listAudit, normalizeAuditFilters } from "@/lib/db/audit-log";

// GET /api/audit?patient_id=&actor_id=&action=&range=today|7d|30d|all&page=  (&format=csv for export)
export async function GET(request) {
  const { ctx, response } = await getApiContext();
  if (response) return response;

  const params = Object.fromEntries(request.nextUrl.searchParams);
  const filters = normalizeAuditFilters(params);
  try {
    if (params.format === "csv") {
      const csv = await auditCsv(ctx, filters);
      return new Response(csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="audit-log-${new Date().toISOString().slice(0, 10)}.csv"`,
          "Cache-Control": "no-store",
        },
      });
    }
    const { rows, total, page, pages, pageSize } = await listAudit(ctx, filters);
    return NextResponse.json({ rows, total, page, pages, pageSize });
  } catch (error) {
    console.error(`[api/audit] ${error.message}`);
    return serverError();
  }
}
