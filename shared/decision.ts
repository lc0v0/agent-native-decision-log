import { z } from "zod";

export const DECISION_STATUSES = ["open", "decided", "archived"] as const;

export const decisionStatusSchema = z.enum(DECISION_STATUSES);

export const decisionSchema = z.object({
  id: z.string(),
  title: z.string(),
  context: z.string(),
  chosenOption: z.string(),
  status: decisionStatusSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type Decision = z.infer<typeof decisionSchema>;
export type DecisionStatus = z.infer<typeof decisionStatusSchema>;
