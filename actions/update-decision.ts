import { defineAction, fail } from "@agent-native/core/action";
import { z } from "zod";

import { requireUserEmail } from "../server/lib/current-user.js";
import { updateDecision } from "../server/lib/decisions.js";
import {
  DECISION_STATUSES,
  decisionSchema,
  decisionStatusSchema,
} from "../shared/decision.js";

const outputSchema = z.object({
  decision: decisionSchema,
});

export default defineAction({
  description:
    "Update one decision record: edit its title, context, chosen option, or status. Use status=decided when a choice is final and status=open to reopen it.",
  schema: z
    .object({
      id: z.string().min(1).describe("Decision id from list-decisions."),
      title: z.string().trim().min(1).max(160).optional(),
      context: z.string().trim().max(4000).optional(),
      chosenOption: z.string().trim().max(300).optional(),
      status: decisionStatusSchema
        .optional()
        .describe(`New status. One of: ${DECISION_STATUSES.join(", ")}.`),
    })
    .refine(
      (args) =>
        args.title !== undefined ||
        args.context !== undefined ||
        args.chosenOption !== undefined ||
        args.status !== undefined,
      { message: "Provide at least one field to update." },
    ),
  outputSchema,
  mcpTool: "search",
  mcpAnnotations: {
    readOnlyHint: false,
    destructiveHint: false,
    openWorldHint: false,
    idempotentHint: false,
  },
  run: async (args, ctx) => {
    const ownerEmail = requireUserEmail(ctx?.userEmail);
    const decision = await updateDecision({
      ownerEmail,
      id: args.id,
      ...(args.title !== undefined ? { title: args.title } : {}),
      ...(args.context !== undefined ? { context: args.context } : {}),
      ...(args.chosenOption !== undefined
        ? { chosenOption: args.chosenOption }
        : {}),
      ...(args.status !== undefined ? { status: args.status } : {}),
    });
    if (!decision) {
      fail("Decision not found.", {
        errorCode: "decision_not_found",
        statusCode: 404,
      });
    }
    return { decision };
  },
});
