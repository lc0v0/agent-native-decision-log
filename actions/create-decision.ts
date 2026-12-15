import { defineAction } from "@agent-native/core/action";
import { z } from "zod";

import { requireUserEmail } from "../server/lib/current-user.js";
import { createDecision } from "../server/lib/decisions.js";
import { decisionSchema } from "../shared/decision.js";

const outputSchema = z.object({
  decision: decisionSchema,
});

export default defineAction({
  description:
    "Create a new open decision record. Use this when the user wants to capture a choice, its context, or a tentative option for later review.",
  schema: z.object({
    title: z
      .string()
      .trim()
      .min(1)
      .max(160)
      .describe("Short decision title, for example: Choose local database."),
    context: z
      .string()
      .trim()
      .max(4000)
      .default("")
      .describe("Background, constraints, and alternatives considered."),
    chosenOption: z
      .string()
      .trim()
      .max(300)
      .default("")
      .describe("Optional decision outcome or tentative option."),
  }),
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
    const decision = await createDecision({
      ownerEmail,
      title: args.title,
      context: args.context,
      chosenOption: args.chosenOption,
    });
    return { decision };
  },
});
