import { Router, type RequestHandler } from 'express';
import type { IdempotencyStore } from '../cache/idempotency';
import { AppError } from '../errors';
import { validarCnpj } from '../validators/cnpj';
import { validarCpf } from '../validators/cpf';

type Kind = 'cpf' | 'cnpj';

function handleValidar(kind: Kind, idempotency: IdempotencyStore): RequestHandler {
  return (req, res) => {
    const record = req.apiKey;
    if (!record) throw new AppError(401, 'INVALID_API_KEY', 'Chave de API inválida.');

    const idemKey = req.header('Idempotency-Key');
    if (idemKey) {
      const cached = idempotency.get(record.key, req.method, kind, idemKey);
      if (cached) {
        res.status(cached.status).json(cached.body);
        return;
      }
    }

    const body = req.body as Record<string, unknown> | undefined;
    const value = body?.[kind];
    if (!body || typeof value !== 'string') {
      throw new AppError(400, 'VALIDATION_ERROR', `Campo ${kind} é obrigatório e deve ser string.`);
    }

    const result = kind === 'cpf' ? validarCpf(value) : validarCnpj(value);

    if (idemKey) {
      idempotency.set(record.key, req.method, kind, idemKey, { status: 200, body: result });
    }

    res.json(result);
  };
}

export function validarRouter(idempotency: IdempotencyStore): Router {
  const router = Router();
  router.post('/cpf/validar', handleValidar('cpf', idempotency));
  router.post('/cnpj/validar', handleValidar('cnpj', idempotency));
  return router;
}
