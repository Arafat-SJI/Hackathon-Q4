import { memoryAction } from "@/lib/api/memory-action";
import { restoreMemory } from "@/lib/db/memory";
import { validateReason } from "@/lib/db/validation";

// POST /api/memory/[memoryId]/restore { reason? }: forgotten -> active.
export const POST = memoryAction("restore", (ctx, row, body) => {
  const { value, errors } = validateReason(body, { required: false });
  if (errors.reason) return { error: { message: errors.reason, fields: errors }, status: 422 };
  return restoreMemory(ctx, row, value);
});
