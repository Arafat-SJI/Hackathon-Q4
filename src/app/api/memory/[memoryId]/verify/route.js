import { memoryAction } from "@/lib/api/memory-action";
import { verifyMemory } from "@/lib/db/memory";

// POST /api/memory/[memoryId]/verify
export const POST = memoryAction("verify", (ctx, row) => verifyMemory(ctx, row));
