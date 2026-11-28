import { Database } from 'bun:sqlite';
import fs from 'node:fs';
import path from 'node:path';

export type DB = Database;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS api_keys (
  key        TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`;

export function createDb(dbPath?: string): DB {
  const resolved = dbPath ?? process.env.DB_PATH ?? path.join(process.cwd(), 'data', 'app.db');
  if (resolved !== ':memory:') {
    fs.mkdirSync(path.dirname(resolved), { recursive: true });
  }

  const db = new Database(resolved);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA synchronous = NORMAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(SCHEMA);
  return db;
}

export interface SeedOptions {
  key?: string;
}

export function seedDevKey(db: DB, opts: SeedOptions = {}): void {
  const key = opts.key ?? process.env.SEED_API_KEY ?? 'dev-key-123';
  db.prepare('INSERT OR IGNORE INTO api_keys (key) VALUES (?)').run(key);
}
