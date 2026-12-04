-- Cloudflare D1 Schema für die globale Bestenliste (SCHAS-ALARM)
-- Manuell ausführen mit:
--   npx wrangler d1 execute schas-alarm-scores --remote --file=schema.sql
-- (Wird beim ersten Request ansonsten auch automatisch angelegt.)

CREATE TABLE IF NOT EXISTS scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  score INTEGER NOT NULL,
  level INTEGER NOT NULL DEFAULT 1,
  trains INTEGER NOT NULL DEFAULT 0,
  time INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_scores_rank ON scores (score DESC, id ASC);
