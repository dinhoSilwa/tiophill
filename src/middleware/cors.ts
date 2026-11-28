import type { RequestHandler } from 'express';

const ALLOW_HEADERS = 'x-api-key, content-type, idempotency-key, accept';
const ALLOW_METHODS = 'GET, POST, OPTIONS';

/**
 * Libera CORS para clientes de navegador (ex.: a extensão do Chrome) e responde
 * ao preflight OPTIONS antes do auth — o browser não envia o header x-api-key no
 * preflight, então ele não pode passar pela autenticação.
 */
export const cors: RequestHandler = (req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', req.header('origin') ?? '*');
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', ALLOW_METHODS);
  res.setHeader('Access-Control-Allow-Headers', ALLOW_HEADERS);
  res.setHeader('Access-Control-Max-Age', '600');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
};
