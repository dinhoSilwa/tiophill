import type { RequestHandler } from 'express';
import { AppError } from '../errors';

const ALLOW_HEADERS = 'content-type, x-api-key, idempotency-key';
const EXPOSE_HEADERS = 'RateLimit-Limit, RateLimit-Remaining, RateLimit-Reset, Retry-After';
const ALLOW_METHODS = 'GET, POST, OPTIONS';

/** `CORS_ORIGINS` separado por vírgula, sem espaços e sem entradas vazias. */
export function parseOrigins(raw = process.env.CORS_ORIGINS): string[] {
  return (raw ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

/**
 * Libera CORS para clientes de navegador (ex.: a extensão do Chrome) e responde
 * ao preflight OPTIONS antes do auth — o browser não envia o header x-api-key no
 * preflight, então ele não pode passar pela autenticação.
 *
 * Lista de origens vazia libera todas; lista preenchida só permite as
 * cadastradas. Requisições sem `Origin` (server-to-server) sempre passam.
 */
export function createCors(allowedOrigins: string[] = parseOrigins()): RequestHandler {
  return (req, res, next) => {
    const origin = req.header('origin');

    if (origin !== undefined && allowedOrigins.length > 0 && !allowedOrigins.includes(origin)) {
      next(new AppError(403, 'CORS_FORBIDDEN', 'Origem não permitida.'));
      return;
    }

    const allowValue = origin ?? (allowedOrigins.length === 0 ? '*' : undefined);
    if (allowValue !== undefined) {
      res.setHeader('Access-Control-Allow-Origin', allowValue);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', ALLOW_METHODS);
      res.setHeader('Access-Control-Allow-Headers', ALLOW_HEADERS);
      res.setHeader('Access-Control-Expose-Headers', EXPOSE_HEADERS);
      res.setHeader('Access-Control-Max-Age', '600');
    }

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  };
}
