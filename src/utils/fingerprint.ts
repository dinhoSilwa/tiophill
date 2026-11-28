import { createHash } from 'node:crypto';

/** Identificador estável para correlacionar requests sem expor a chave em log. */
export function fingerprintApiKey(key: string): string {
  return createHash('sha256').update(key).digest('hex').slice(0, 12);
}
