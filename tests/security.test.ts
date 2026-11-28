process.env.SEED_API_KEY = 'telemetry-test-key';
delete process.env.CORS_ORIGINS;

import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import request from 'supertest';
import { createApp, type AppBundle } from '../src/index';
import { fingerprintApiKey } from '../src/utils/fingerprint';

let bundle: AppBundle;

beforeAll(() => {
  bundle = createApp({ dbPath: ':memory:' });
});

afterAll(() => {
  bundle.close();
});

describe('telemetria', () => {
  it('não grava a API key; usa um fingerprint', async () => {
    const previous = process.env.TELEMETRY_DISABLED;
    process.env.TELEMETRY_DISABLED = '';

    const chunks: string[] = [];
    const originalWrite = process.stdout.write;
    process.stdout.write = ((chunk: string | Uint8Array) => {
      chunks.push(typeof chunk === 'string' ? chunk : Buffer.from(chunk).toString());
      return true;
    }) as typeof process.stdout.write;

    try {
      await request(bundle.app)
        .get('/v1/cpf')
        .set('x-api-key', 'telemetry-test-key')
        .expect(200);
      await new Promise((resolve) => setImmediate(resolve));
    } finally {
      process.stdout.write = originalWrite;
      process.env.TELEMETRY_DISABLED = previous;
    }

    const output = chunks.join('');
    expect(output).toContain('request.completed');
    expect(output).not.toContain('telemetry-test-key');
    expect(output).toContain(fingerprintApiKey('telemetry-test-key'));
  });

  it('fingerprint é determinístico, curto e não contém a chave', () => {
    const key = 'tk_algumaChaveSecreta';
    expect(fingerprintApiKey(key)).toBe(fingerprintApiKey(key));
    expect(fingerprintApiKey(key)).toHaveLength(12);
    expect(fingerprintApiKey(key)).not.toContain(key);
    expect(fingerprintApiKey('outra-chave')).not.toBe(fingerprintApiKey(key));
  });
});
