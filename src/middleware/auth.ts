import type { RequestHandler } from 'express';
import type { ApiKeyCache } from '../cache/apiKeys';
import { AppError } from '../errors';
import { emit } from '../telemetry';

export function auth(cache: ApiKeyCache): RequestHandler {
  return (req, _res, next) => {
    const key = req.header('x-api-key');
    const path = req.originalUrl.split('?')[0];
    if (!key) {
      emit({ event: 'auth.failed', reason: 'missing', path });
      next(new AppError(401, 'MISSING_API_KEY', 'Header x-api-key ausente.'));
      return;
    }
    const record = cache.get(key);
    if (!record) {
      emit({ event: 'auth.failed', reason: 'invalid', path, keyLength: key.length });
      next(new AppError(401, 'INVALID_API_KEY', 'Chave de API inválida.'));
      return;
    }
    req.apiKey = record;
    next();
  };
}
