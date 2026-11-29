/**
 * Carrega o `.env` no Node via `process.loadEnvFile` (Node 20.12+).
 * No Bun é no-op — o Bun já carrega `.env` automaticamente.
 * Importe este módulo antes de qualquer código que leia `process.env`.
 */
type ProcessWithEnvFile = typeof process & { loadEnvFile?: (path?: string) => void };

const loadEnvFile = (process as ProcessWithEnvFile).loadEnvFile;
if (typeof loadEnvFile === 'function') {
  try {
    loadEnvFile();
  } catch {
    // `.env` é opcional
  }
}

export {};
