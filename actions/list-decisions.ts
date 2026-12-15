import { defineAction } from "@agent-native/core/action";
import { z } from "zod";

import { requireUserEmail } from "../server/lib/current-user.js";
import { listDecisions } from "../server/lib/decisions.js";
import {
  DECISION_STATUSES,
  decisionSchema,
  decisionStatusSchema,
} from "../shared/decision.js";

const outputSchema = z.object({
  decisions: z.array(decisionSchema),
});

export default defineAction({
  description:
    "List decision records owned by the current user, newest first. Use this before summarizing the decision log or when an update needs an existing id.",
  schema: z.object({
    status: decisionStatusSchema
      .optional()
      .describe(
        `Optional status filter. One of: ${DECISION_STATUSES.join(", ")}.`,
      ),
  }),
  outputSchema,
  http: { method: "GET" },
  readOnly: true,
  mcpTool: "search",
  run: async (args, ctx) => {
    const ownerEmail = requireUserEmail(ctx?.userEmail);
    const decisions = await listDecisions(ownerEmail, args.status);
    return { decisions };
  },
});
