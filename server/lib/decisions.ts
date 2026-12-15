import { and, desc, eq } from "drizzle-orm";

import type { Decision, DecisionStatus } from "../../shared/decision.js";
import { getDb } from "../db/index.js";
import { decisions, type DecisionRow } from "../db/schema.js";

function toDecision(row: DecisionRow): Decision {
  return {
    id: row.id,
    title: row.title,
    context: row.context,
    chosenOption: row.chosenOption,
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function listDecisions(
  ownerEmail: string,
  status?: DecisionStatus,
): Promise<Decision[]> {
  const filters = status
    ? and(eq(decisions.ownerEmail, ownerEmail), eq(decisions.status, status))
    : eq(decisions.ownerEmail, ownerEmail);

  const rows = await getDb()
    .select()
    .from(decisions)
    .where(filters)
    .orderBy(desc(decisions.createdAt));

  return rows.map(toDecision);
}

export async function createDecision(input: {
  ownerEmail: string;
  title: string;
  context?: string;
  chosenOption?: string;
}): Promise<Decision> {
  const now = new Date().toISOString();
  const rows = await getDb()
    .insert(decisions)
    .values({
      id: crypto.randomUUID(),
      title: input.title.trim(),
      context: input.context?.trim() ?? "",
      chosenOption: input.chosenOption?.trim() ?? "",
      status: "open",
      ownerEmail: input.ownerEmail,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  return toDecision(rows[0]!);
}

export async function updateDecision(input: {
  ownerEmail: string;
  id: string;
  title?: string;
  context?: string;
  chosenOption?: string;
  status?: DecisionStatus;
}): Promise<Decision | null> {
  const patch = {
    ...(input.title !== undefined ? { title: input.title.trim() } : {}),
    ...(input.context !== undefined ? { context: input.context.trim() } : {}),
    ...(input.chosenOption !== undefined
      ? { chosenOption: input.chosenOption.trim() }
      : {}),
    ...(input.status !== undefined ? { status: input.status } : {}),
    updatedAt: new Date().toISOString(),
  };

  const rows = await getDb()
    .update(decisions)
    .set(patch)
    .where(
      and(
        eq(decisions.id, input.id),
        eq(decisions.ownerEmail, input.ownerEmail),
      ),
    )
    .returning();

  return rows[0] ? toDecision(rows[0]) : null;
}

export async function deleteDecision(input: {
  ownerEmail: string;
  id: string;
}): Promise<boolean> {
  const rows = await getDb()
    .delete(decisions)
    .where(
      and(
        eq(decisions.id, input.id),
        eq(decisions.ownerEmail, input.ownerEmail),
      ),
    )
    .returning({ id: decisions.id });

  return rows.length > 0;
}
