import { sql } from "drizzle-orm";
import { index, pgTable, text } from "drizzle-orm/pg-core";

export const decisions = pgTable(
  "decisions",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    context: text("context").notNull().default(""),
    chosenOption: text("chosen_option").notNull().default(""),
    status: text("status", {
      enum: ["open", "decided", "archived"],
    })
      .notNull()
      .default("open"),
    ownerEmail: text("owner_email").notNull(),
    createdAt: text("created_at")
      .notNull()
      .default(sql`now()`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`now()`),
  },
  (table) => ({
    ownerStatusIdx: index("decisions_owner_status_idx").on(
      table.ownerEmail,
      table.status,
    ),
    ownerCreatedAtIdx: index("decisions_owner_created_at_idx").on(
      table.ownerEmail,
      table.createdAt,
    ),
  }),
);

export type DecisionRow = typeof decisions.$inferSelect;
export type NewDecisionRow = typeof decisions.$inferInsert;
