import type { DB } from '../db/connection';

export interface ApiKeyRecord {
  key: string;
}

/**
 * Registro de API keys em memória, carregado no boot. Mantém a autenticação
 * fora do caminho crítico (sem consulta SQL por requisição).
 */
export class ApiKeyCache {
  private readonly keys = new Set<string>();

  constructor(private readonly db: DB) {
    this.reload();
  }

  reload(): void {
    const rows = this.db.prepare('SELECT key FROM api_keys').all() as { key: string }[];
    this.keys.clear();
    for (const row of rows) this.keys.add(row.key);
  }

  has(key: string): boolean {
    return this.keys.has(key);
  }

  get(key: string): ApiKeyRecord | undefined {
    return this.keys.has(key) ? { key } : undefined;
  }
}
