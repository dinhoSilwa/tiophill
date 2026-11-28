process.env.TELEMETRY_DISABLED = '1';
process.env.SEED_API_KEY = 'dev-key-123';
delete process.env.CORS_ORIGINS;

import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { createApp, type AppBundle } from '../src/index';

const DEV_KEY = 'dev-key-123';

let bundle: AppBundle;

function api() {
  return request(bundle.app);
}

function addKey(key: string): void {
  bundle.db.prepare('INSERT OR REPLACE INTO api_keys (key) VALUES (?)').run(key);
  bundle.cache.reload();
}

function luhnValid(numero: string): boolean {
  let sum = 0;
  const reversed = numero.split('').reverse();
  reversed.forEach((char, index) => {
    let digit = Number(char);
    if (index % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  });
  return sum % 10 === 0;
}

beforeAll(() => {
  bundle = createApp({ dbPath: ':memory:' });
});

afterAll(() => {
  bundle.close();
});

describe('GET /v1/cpf', () => {
  it('gera um CPF que passa em POST /v1/cpf/validar', async () => {
    const generated = await api().get('/v1/cpf').set('x-api-key', DEV_KEY).expect(200);
    expect(generated.body.cpf).toMatch(/^\d{11}$/);

    const validated = await api()
      .post('/v1/cpf/validar')
      .set('x-api-key', DEV_KEY)
      .send({ cpf: generated.body.cpf })
      .expect(200);

    expect(validated.body.valid).toBe(true);
    expect(validated.body.cpf).toBe(generated.body.cpf);
  });
});

describe('GET /v1/cnpj', () => {
  it('gera CNPJ legado válido', async () => {
    const generated = await api()
      .get('/v1/cnpj?format=legacy')
      .set('x-api-key', DEV_KEY)
      .expect(200);

    expect(generated.body.formato).toBe('legacy');
    expect(generated.body.cnpj).toMatch(/^\d{14}$/);

    const validated = await api()
      .post('/v1/cnpj/validar')
      .set('x-api-key', DEV_KEY)
      .send({ cnpj: generated.body.cnpj })
      .expect(200);

    expect(validated.body.valid).toBe(true);
  });

  it('gera CNPJ alfanumérico válido por padrão', async () => {
    const generated = await api().get('/v1/cnpj').set('x-api-key', DEV_KEY).expect(200);

    expect(generated.body.formato).toBe('alpha');
    expect(generated.body.cnpj).toMatch(/^[0-9A-Z]{14}$/);

    const validated = await api()
      .post('/v1/cnpj/validar')
      .set('x-api-key', DEV_KEY)
      .send({ cnpj: generated.body.cnpjFormatado })
      .expect(200);

    expect(validated.body.valid).toBe(true);
  });

  it('rejeita format inválido com 400', async () => {
    const res = await api().get('/v1/cnpj?format=xyz').set('x-api-key', DEV_KEY).expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('GET /v1/cartao-credito', () => {
  it('gera cartão com Luhn válido', async () => {
    const res = await api()
      .get('/v1/cartao-credito?bandeira=visa')
      .set('x-api-key', DEV_KEY)
      .expect(200);

    expect(res.body.bandeira).toBe('visa');
    expect(res.body.numero).toHaveLength(16);
    expect(luhnValid(res.body.numero)).toBe(true);
  });

  it('rejeita bandeira inválida com 400', async () => {
    const res = await api()
      .get('/v1/cartao-credito?bandeira=diners')
      .set('x-api-key', DEV_KEY)
      .expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('POST /v1/cpf/validar', () => {
  it('marca CPF com todos os dígitos iguais como ALL_SAME_DIGITS', async () => {
    const res = await api()
      .post('/v1/cpf/validar')
      .set('x-api-key', DEV_KEY)
      .send({ cpf: '11111111111' })
      .expect(200);

    expect(res.body.valid).toBe(false);
    expect(res.body.reason).toBe('ALL_SAME_DIGITS');
  });

  it('marca DV incorreto como INVALID_CHECK_DIGIT', async () => {
    const res = await api()
      .post('/v1/cpf/validar')
      .set('x-api-key', DEV_KEY)
      .send({ cpf: '529.982.247-24' })
      .expect(200);

    expect(res.body.valid).toBe(false);
    expect(res.body.reason).toBe('INVALID_CHECK_DIGIT');
  });
});

describe('POST /v1/cnpj/validar', () => {
  it('retorna 400 VALIDATION_ERROR quando o campo não é string', async () => {
    const res = await api()
      .post('/v1/cnpj/validar')
      .set('x-api-key', DEV_KEY)
      .send({ cnpj: 123 })
      .expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('retorna 200 INVALID_CHARACTERS para caracteres fora de 0-9A-Z', async () => {
    const res = await api()
      .post('/v1/cnpj/validar')
      .set('x-api-key', DEV_KEY)
      .send({ cnpj: '12.ABC.345/01DE-3?' })
      .expect(200);
    expect(res.body.valid).toBe(false);
    expect(res.body.reason).toBe('INVALID_CHARACTERS');
  });
});

describe('Autenticação', () => {
  it('retorna 401 MISSING_API_KEY sem header', async () => {
    const res = await api().get('/v1/cpf').expect(401);
    expect(res.body.error.code).toBe('MISSING_API_KEY');
  });

  it('retorna 401 INVALID_API_KEY com chave inexistente', async () => {
    const res = await api().get('/v1/cpf').set('x-api-key', 'nao-existe').expect(401);
    expect(res.body.error.code).toBe('INVALID_API_KEY');
  });
});

describe('Idempotência', () => {
  it('replay com a mesma Idempotency-Key devolve a mesma resposta', async () => {
    addKey('idem-key');
    const payload = { cpf: '52998224725' };

    const first = await api()
      .post('/v1/cpf/validar')
      .set('x-api-key', 'idem-key')
      .set('Idempotency-Key', 'abc-123')
      .send(payload)
      .expect(200);

    const replay = await api()
      .post('/v1/cpf/validar')
      .set('x-api-key', 'idem-key')
      .set('Idempotency-Key', 'abc-123')
      .send(payload)
      .expect(200);

    expect(replay.body).toEqual(first.body);
  });
});

describe('Rate limiting', () => {
  it('retorna 429 com Retry-After ao exceder o bucket', async () => {
    const tight = createApp({ dbPath: ':memory:', rateLimit: { perSecond: 1, burst: 1 } });
    try {
      await request(tight.app).get('/v1/cpf').set('x-api-key', DEV_KEY).expect(200);
      const second = await request(tight.app)
        .get('/v1/cpf')
        .set('x-api-key', DEV_KEY)
        .expect(429);

      expect(second.body.error.code).toBe('RATE_LIMITED');
      expect(second.headers['retry-after']).toBeDefined();
    } finally {
      tight.close();
    }
  });

  it('aplica os defaults de 10/s com burst 30', async () => {
    const def = createApp({ dbPath: ':memory:' });
    try {
      let limited = 0;
      for (let i = 0; i < 60; i += 1) {
        const res = await request(def.app).get('/v1/cpf').set('x-api-key', DEV_KEY);
        if (res.status === 429) limited += 1;
      }
      expect(limited).toBeGreaterThan(0);
    } finally {
      def.close();
    }
  });
});

describe('GET /health', () => {
  it('responde 200 sem chave e sem consumir crédito', async () => {
    const res = await api().get('/health').expect(200);
    expect(res.body.status).toBe('ok');
    expect(typeof res.body.uptime).toBe('number');
  });
});

describe('Seed', () => {
  it('gera uma chave tk_ quando SEED_API_KEY está ausente e o banco está vazio', async () => {
    const previous = process.env.SEED_API_KEY;
    delete process.env.SEED_API_KEY;

    const fresh = createApp({ dbPath: ':memory:' });
    try {
      const rows = fresh.db.prepare('SELECT key FROM api_keys').all() as { key: string }[];
      expect(rows).toHaveLength(1);
      expect(rows[0].key).toMatch(/^tk_/);

      await request(fresh.app).get('/v1/cpf').set('x-api-key', rows[0].key).expect(200);
    } finally {
      fresh.close();
      if (previous === undefined) delete process.env.SEED_API_KEY;
      else process.env.SEED_API_KEY = previous;
    }
  });
});

describe('CORS', () => {
  it('permite origem listada, rejeita não listada e libera sem Origin', async () => {
    const previous = process.env.CORS_ORIGINS;
    process.env.CORS_ORIGINS = 'https://ok.example, chrome-extension://abc';

    const scoped = createApp({ dbPath: ':memory:' });
    try {
      const allowed = await request(scoped.app)
        .get('/v1/cpf')
        .set('x-api-key', DEV_KEY)
        .set('Origin', 'https://ok.example');
      expect(allowed.headers['access-control-allow-origin']).toBe('https://ok.example');
      expect(allowed.headers['access-control-expose-headers']).toContain('RateLimit-Remaining');

      const blocked = await request(scoped.app)
        .get('/v1/cpf')
        .set('x-api-key', DEV_KEY)
        .set('Origin', 'https://evil.example')
        .expect(403);
      expect(blocked.body.error.code).toBe('CORS_FORBIDDEN');

      const noOrigin = await request(scoped.app).get('/v1/cpf').set('x-api-key', DEV_KEY).expect(200);
      expect(noOrigin.headers['access-control-allow-origin']).toBeUndefined();
    } finally {
      scoped.close();
      if (previous === undefined) delete process.env.CORS_ORIGINS;
      else process.env.CORS_ORIGINS = previous;
    }
  });

  it('libera qualquer origem quando CORS_ORIGINS está vazio', async () => {
    const previous = process.env.CORS_ORIGINS;
    delete process.env.CORS_ORIGINS;

    const open = createApp({ dbPath: ':memory:' });
    try {
      const res = await request(open.app)
        .get('/v1/cpf')
        .set('x-api-key', DEV_KEY)
        .set('Origin', 'https://qualquer.example');
      expect(res.headers['access-control-allow-origin']).toBe('https://qualquer.example');
    } finally {
      open.close();
      if (previous !== undefined) process.env.CORS_ORIGINS = previous;
    }
  });
});
