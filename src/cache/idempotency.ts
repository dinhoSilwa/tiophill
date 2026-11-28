export interface CachedResponse {
  status: number;
  body: unknown;
}

interface Entry extends CachedResponse {
  expiresAt: number;
}

const DEFAULT_TTL_MS = 24 * 60 * 60 * 1000;

export class IdempotencyStore {
  private readonly map = new Map<string, Entry>();

  constructor(private readonly ttlMs: number = DEFAULT_TTL_MS) {}

  private static key(apiKey: string, method: string, path: string, idemKey: string): string {
    return `${apiKey}|${method}|${path}|${idemKey}`;
  }

  get(apiKey: string, method: string, path: string, idemKey: string): CachedResponse | undefined {
    const k = IdempotencyStore.key(apiKey, method, path, idemKey);
    const entry = this.map.get(k);
    if (!entry) return undefined;
    if (entry.expiresAt < Date.now()) {
      this.map.delete(k);
      return undefined;
    }
    return { status: entry.status, body: entry.body };
  }

  set(apiKey: string, method: string, path: string, idemKey: string, response: CachedResponse): void {
    const k = IdempotencyStore.key(apiKey, method, path, idemKey);
    this.map.set(k, { ...response, expiresAt: Date.now() + this.ttlMs });
  }
}
