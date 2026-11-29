import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { emit } from '../telemetry';
import { openDatabase, type DB } from './driver';

export type { DB } from './driver';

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

  const db = openDatabase(resolved);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA synchronous = NORMAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(SCHEMA);
  return db;
}

export interface SeedOptions {
  key?: string;
}

/**
 * Semeia a chave de API no boot.
 *
 * - `SEED_API_KEY` definida: insere a chave (INSERT OR IGNORE) e registra
 *   `api_key.seeded` quando ela é nova.
 * - Sem `SEED_API_KEY` e banco vazio: gera `tk_…`, insere e registra
 *   `api_key.generated` — a chave só é exibida uma vez.
 */
export function seedApiKey(db: DB, opts: SeedOptions = {}): void {
  const key = (opts.key ?? process.env.SEED_API_KEY)?.trim();

  if (key) {
    const result = db.prepare('INSERT OR IGNORE INTO api_keys (key) VALUES (?)').run(key);
    if (result.changes === 1) {
      emit({ event: 'api_key.seeded', source: 'env' });
    }
    return;
  }

  const row = db.prepare('SELECT COUNT(*) AS total FROM api_keys').get() as { total: number };
  if (row.total > 0) return;

  const generated = `tk_${randomBytes(24).toString('base64url')}`;
  db.prepare('INSERT INTO api_keys (key) VALUES (?)').run(generated);
  emit({
    event: 'api_key.generated',
    apiKey: generated,
    message: 'Chave de API gerada. Exibida apenas uma vez — guarde-a agora.',
  });
}
