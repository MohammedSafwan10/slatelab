/** One SQLite file holds accounts (Better Auth) and what each account used. Server only. */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { getSecret } from "astro:env/server";

let db: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (db) return db;
  // On a host this folder must be a volume, or accounts vanish with the next deploy.
  const dir = getSecret("DATA_DIR") || "./data";
  mkdirSync(dir, { recursive: true });
  db = new DatabaseSync(join(dir, "slatelab.db"));
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 4000;
    CREATE TABLE IF NOT EXISTS usage (
      id INTEGER PRIMARY KEY,
      user_id TEXT NOT NULL,
      route TEXT NOT NULL,
      cost INTEGER NOT NULL,
      detail TEXT,
      language TEXT,
      at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS usage_user ON usage (user_id, route, at);
    CREATE INDEX IF NOT EXISTS usage_route ON usage (route, at);
  `);
  return db;
}
