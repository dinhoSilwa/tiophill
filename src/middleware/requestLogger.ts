import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';
import { emit } from '../telemetry';
import { fingerprintApiKey } from '../utils/fingerprint';

export const requestLogger: RequestHandler = (req, res, next) => {
  req.requestId = `req_${randomUUID().replace(/-/g, '')}`;
  const start = process.hrtime.bigint();

  res.on('finish', () => {
    const latencyMs = Number(process.hrtime.bigint() - start) / 1e6;
    emit({
      event: 'request.completed',
      requestId: req.requestId,
      apiKeyFingerprint: req.apiKey ? fingerprintApiKey(req.apiKey.key) : null,
      method: req.method,
      path: req.originalUrl.split('?')[0],
      status: res.statusCode,
      latencyMs: Math.round(latencyMs * 100) / 100,
      rateLimited: res.statusCode === 429,
    });
  });

  next();
};
