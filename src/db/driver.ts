import { createRequire } from 'node:module';

/**
 * Interface mínima de SQLite usada pela aplicação. Mantém o código
 * independente de runtime: `bun:sqlite` no Bun, `node:sqlite` no Node.
 */
export interface DriverStatement {
  run(...params: unknown[]): { changes: number | bigint; lastInsertRowid: number | bigint };
  get(...params: unknown[]): unknown;
  all(...params: unknown[]): unknown[];
}

export interface DB {
  exec(sql: string): void;
  prepare(sql: string): DriverStatement;
  close(): void;
}

type DatabaseCtor = new (path: string) => DB;

function loadDatabaseCtor(): DatabaseCtor {
  const isBun = typeof (globalThis as { Bun?: unknown }).Bun !== 'undefined';
  const req = createRequire(import.meta.url);
  // Require dinâmico evita que o compilador/bundler tente resolver o módulo
  // do outro runtime; ambos são builtins do runtime correspondente.
  return (isBun ? req('bun:sqlite').Database : req('node:sqlite').DatabaseSync) as DatabaseCtor;
}

export function openDatabase(path: string): DB {
  const Ctor = loadDatabaseCtor();
  return new Ctor(path);
}
