import { runMigrations } from "@agent-native/core/db";

export default runMigrations(
  [
    {
      version: 1,
      name: "decision-log-decisions-table",
      sql: `CREATE TABLE IF NOT EXISTS decisions (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  context TEXT NOT NULL DEFAULT '',
  chosen_option TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'decided', 'archived')),
  owner_email TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP::text,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP::text
);
CREATE INDEX IF NOT EXISTS decisions_owner_status_idx
  ON decisions (owner_email, status);
CREATE INDEX IF NOT EXISTS decisions_owner_created_at_idx
  ON decisions (owner_email, created_at);`,
    },
  ],
  { table: "decision_log_app_migrations" },
);
