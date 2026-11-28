import type { ApiKeyRecord } from '../cache/apiKeys';

declare global {
  namespace Express {
    interface Request {
      apiKey?: ApiKeyRecord;
      requestId?: string;
    }
  }
}

export {};
