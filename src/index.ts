import express from 'express';
import swaggerUi from 'swagger-ui-express';
import { ApiKeyCache } from './cache/apiKeys';
import { IdempotencyStore } from './cache/idempotency';
import { createDb, seedApiKey, type DB } from './db/connection';
import { openapiSpec } from './docs';
import { auth } from './middleware/auth';
import { createCors } from './middleware/cors';
import { errorHandler, notFound } from './middleware/error';
import { rateLimit, type RateLimitConfig } from './middleware/rateLimit';
import { requestLogger } from './middleware/requestLogger';
import { cartaoRouter } from './routes/cartao';
import { cnpjRouter } from './routes/cnpj';
import { cpfRouter } from './routes/cpf';
import { pessoasRouter } from './routes/pessoas';
import { validarRouter } from './routes/validar';

export interface AppOptions {
  dbPath?: string;
  seed?: boolean;
  rateLimit?: RateLimitConfig;
}

export interface AppBundle {
  app: express.Express;
  db: DB;
  cache: ApiKeyCache;
  close: () => void;
}

export function createApp(options: AppOptions = {}): AppBundle {
  const db = createDb(options.dbPath);
  if (options.seed !== false) seedApiKey(db);

  const cache = new ApiKeyCache(db);
  const idempotency = new IdempotencyStore();

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));
  app.use(requestLogger);
  app.use(createCors());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', uptime: process.uptime() });
  });

  app.get('/openapi.json', (_req, res) => {
    res.json(openapiSpec);
  });
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapiSpec));

  const authenticate = auth(cache);
  const limiter = rateLimit(options.rateLimit);

  const v1 = express.Router();
  v1.use(authenticate);
  v1.use(limiter);
  v1.use(cpfRouter());
  v1.use(cnpjRouter());
  v1.use(pessoasRouter());
  v1.use(cartaoRouter());
  v1.use(validarRouter(idempotency));
  app.use('/v1', v1);

  app.use(notFound);
  app.use(errorHandler);

  const close = (): void => {
    db.close();
  };

  return { app, db, cache, close };
}
