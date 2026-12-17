import { memoryAction } from "@/lib/api/memory-action";
import { forgetMemory } from "@/lib/db/memory";
import { validateReason } from "@/lib/db/validation";

// POST /api/memory/[memoryId]/forget { reason } (required). Soft delete: status 'forgotten'.
export const POST = memoryAction("forget", (ctx, row, body) => {
  const { value, errors } = validateReason(body);
  if (errors.reason) return { error: { message: errors.reason, fields: errors }, status: 422 };
  return forgetMemory(ctx, row, value);
});
