import { defineAction, fail } from "@agent-native/core/action";
import { z } from "zod";

import { requireUserEmail } from "../server/lib/current-user.js";
import { deleteDecision } from "../server/lib/decisions.js";

const outputSchema = z.object({
  ok: z.literal(true),
  id: z.string(),
});

export default defineAction({
  description:
    "Delete one decision record permanently. Ask the user to confirm before calling this action.",
  schema: z.object({
    id: z.string().min(1).describe("Decision id from list-decisions."),
  }),
  outputSchema,
  http: { method: "DELETE" },
  mcpTool: "search",
  mcpAnnotations: {
    readOnlyHint: false,
    destructiveHint: true,
    openWorldHint: false,
    idempotentHint: true,
  },
  run: async (args, ctx) => {
    const ownerEmail = requireUserEmail(ctx?.userEmail);
    const deleted = await deleteDecision({ ownerEmail, id: args.id });
    if (!deleted) {
      fail("Decision not found.", {
        errorCode: "decision_not_found",
        statusCode: 404,
      });
    }
    return { ok: true as const, id: args.id };
  },
});
