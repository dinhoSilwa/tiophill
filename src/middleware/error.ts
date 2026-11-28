import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError } from '../errors';

export const notFound: RequestHandler = (req, _res, next) => {
  next(new AppError(404, 'NOT_FOUND', `Rota ${req.method} ${req.path} não encontrada.`));
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  const isJsonParseError =
    err !== null && typeof err === 'object' && (err as { type?: string }).type === 'entity.parse.failed';

  if (isJsonParseError) {
    res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: 'Corpo JSON inválido.' },
    });
    return;
  }

  const isApp = err instanceof AppError;
  const status = isApp ? err.status : 500;
  const code = isApp ? err.code : 'INTERNAL_ERROR';

  if (!isApp) {
    console.error('[error]', err);
  }

  const error: { code: string; message: string; details?: unknown } = {
    code,
    message: isApp ? err.message : 'Erro interno inesperado.',
  };
  if (isApp && err.details) error.details = err.details;

  res.status(status).json({ error });
};
