import type { RequestHandler } from 'express';
import { AppError } from '../errors';
import { emit } from '../telemetry';
import { fingerprintApiKey } from '../utils/fingerprint';

interface Bucket {
  tokens: number;
  lastRefillMs: number;
}

export interface RateLimitConfig {
  perSecond?: number;
  burst?: number;
}

/**
 * Token bucket em memória, por API key, com limite único configurável por
 * RATE_LIMIT_PER_S / RATE_LIMIT_BURST.
 */
export function rateLimit(config: RateLimitConfig = {}): RequestHandler {
  const perSecond = config.perSecond ?? Number(process.env.RATE_LIMIT_PER_S ?? 10);
  const burst = config.burst ?? Number(process.env.RATE_LIMIT_BURST ?? 30);
  const buckets = new Map<string, Bucket>();

  return (req, res, next) => {
    const record = req.apiKey;
    if (!record) {
      next(new AppError(401, 'INVALID_API_KEY', 'Chave de API inválida.'));
      return;
    }

    const now = Date.now();
    const bucket = buckets.get(record.key) ?? { tokens: burst, lastRefillMs: now };

    const elapsedSeconds = (now - bucket.lastRefillMs) / 1000;
    bucket.tokens = Math.min(burst, bucket.tokens + elapsedSeconds * perSecond);
    bucket.lastRefillMs = now;

    res.setHeader('RateLimit-Limit', String(perSecond));

    if (bucket.tokens < 1) {
      const retryAfter = Math.max(1, Math.ceil((1 - bucket.tokens) / perSecond));
      res.setHeader('RateLimit-Remaining', '0');
      res.setHeader('RateLimit-Reset', String(retryAfter));
      res.setHeader('Retry-After', String(retryAfter));
      buckets.set(record.key, bucket);
      emit({
        event: 'rate_limit.exceeded',
        apiKeyFingerprint: fingerprintApiKey(record.key),
        path: req.originalUrl.split('?')[0],
        retryAfter,
      });
      next(new AppError(429, 'RATE_LIMITED', 'Limite de requisições excedido.', { retryAfter }));
      return;
    }

    bucket.tokens -= 1;
    buckets.set(record.key, bucket);

    res.setHeader('RateLimit-Remaining', String(Math.floor(bucket.tokens)));
    const reset = Math.ceil((burst - bucket.tokens) / perSecond);
    res.setHeader('RateLimit-Reset', String(reset));

    next();
  };
}
