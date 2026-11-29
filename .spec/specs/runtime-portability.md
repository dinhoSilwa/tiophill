# SPEC-006 — Portabilidade de runtime: Node.js + Bun (qualquer gerenciador de pacotes)

- **ID:** SPEC-006 · **Status:** implementado · **Atualizado:** 2026-11-28
- **Depende de:** SPEC-001 (API)
- **Relacionado:** DEC-004 (stack Bun — revisada), DEC-034 (implementada)
- **Pedido do usuário:** poder usar qualquer gerenciador de pacotes (npm, yarn, pnpm, bun) — sem acoplar ao Bun.

## Objetivo (alcançado)

API e testes **executam tanto em Bun ≥ 1.3 quanto em Node.js ≥ 22**, de modo que npm, yarn, pnpm ou bun instalem e rodem o projeto. Bun deixou de ser **requisito** e é **caminho rápido opcional**.

## Resultado

| Ponto | Antes | Depois |
|---|---|---|
| Banco | `bun:sqlite` fixo | driver plugável: `bun:sqlite` no Bun, `node:sqlite` no Node |
| Testes | `bun:test` | `vitest` (roda nos dois) |
| Execução TS no Node | impossível | `tsx` (scripts `*:node`) |
| `.env` | só Bun | `process.loadEnvFile()` no Node (no-op no Bun), sem `dotenv` |
| Scripts | só `bun …` | lanes `bun …` e `:node`; `test`/`typecheck` iguais |
| Docker | Bun | mantido Bun (imagem publicada inalterada) |
| CI | só Bun | matrix **Bun + Node 22/24** |

## Design implementado

### 1. Driver SQLite plugável — `src/db/driver.ts` (novo)
- Interface própria `DB`/`DriverStatement` (`exec`, `prepare().run/get/all`, `close`) — o resto do código não muda.
- `openDatabase(path)` escolhe o driver em runtime via `createRequire(import.meta.url)`:
  `globalThis.Bun` presente → `bun:sqlite` (`Database`); senão → `node:sqlite` (`DatabaseSync`).
- Require **dinâmico** evita que o `tsc`/bundler tente resolver o módulo do outro runtime.
- `src/db/connection.ts` usa `openDatabase` e reexporta `type DB`; `src/index.ts` e `src/cache/apiKeys.ts` só importam o tipo.
- `node:sqlite` é experimental (emite `ExperimentalWarning`) — documentado no README, Node ≥ 22.

### 2. Testes — `vitest`
- 4 arquivos migrados (`api.test.ts`, `generators.test.ts`, `security.test.ts`, `history.test.js`): `bun:test` → `vitest`. `describe/expect/it/beforeAll/afterAll` compatíveis.
- `vitest.config.ts` (environment `node`, include `tests/**/*.test.{ts,js}`).
- Suíte: **39 testes verdes** em Node e via `bun run test`.

### 3. TypeScript no Node — `tsx` (não `tsc` emit)
- Decisão: usar `tsx` no lane Node (`dev:node`/`start:node`/`seed:node`). Motivo: o código usa **imports relativos sem extensão** (~49 ocorrências); Node ESM exige extensão, e um emit `tsc`→`node dist` quebraria. `tsx` resolve TS+ESM sem churn.
- `build` continua `bun build --target bun` (usado pelo Docker); não há artefato Node compilado (Docker continua Bun).
- `tsconfig.json` inalterado (`types: ["bun"]`, `noEmit`) para o typecheck.

### 4. `.env` portátil — `src/env.ts` (novo)
- Usa `process.loadEnvFile()` quando disponível (Node 20.12+); no Bun é no-op (o Bun já carrega `.env`). **Sem `dotenv`.**
- Importado primeiro em `src/server.ts` e `scripts/seed.ts`. Não sobrescreve variáveis já definidas.

### 5. Scripts (`package.json`)
| Script | Bun | Node |
|---|---|---|
| dev | `bun --watch src/server.ts` | `tsx watch src/server.ts` |
| start | `bun src/server.ts` | `tsx src/server.ts` |
| build | `bun build … --target bun` | — |
| seed | `bun scripts/seed.ts` | `tsx scripts/seed.ts` |
| test | `vitest run` | `vitest run` |
| typecheck | `tsc --noEmit` | `tsc --noEmit` |

Scripts: `dev:node`, `start:node`, `seed:node`, `test`, `test:watch`, `typecheck`. `devDependencies` ganharam `tsx` e `vitest`.

### 6. Gerenciadores e lockfile
- `package.json` é a fonte de verdade; qualquer PM instala.
- Mantido **só `bun.lock`** (regerado com `vitest`/`tsx`); npm/yarn/pnpm resolvem do `package.json`. Nenhum lockfile extra commitado.

### 7. Docker e CI — `.github/workflows/ci.yml`
- **Docker:** inalterado (`oven/bun:1.3-slim`).
- **CI:** job `bun` (typecheck, `bun run test`, `build`, smoke do `dist`) + job `node` (matrix **22/24**: `npm install`, `npm run typecheck`, `npm test`, smoke via `npm run start:node` + `/health` + `/v1/cpf` 200).

## Arquivos afetados (reais)
- Novos: `src/db/driver.ts`, `src/env.ts`, `vitest.config.ts`.
- Alterados: `src/db/connection.ts`, `src/server.ts`, `scripts/seed.ts`, os 4 arquivos de teste, `package.json`, `.github/workflows/ci.yml`, `.env.example`, `README.md`, `bun.lock`.

## Critérios de aceite
- [x] `npm install && npm test` → 4 suítes verdes em Node (39 testes).
- [x] `npm run start:node` sobe; `GET /health` → 200; `POST/GET /v1/cpf` sem chave → 401 e com chave → 200.
- [x] `bun run test` (39) e `bun src/server.ts` + `bun dist/server.js` funcionam (sem regressão).
- [x] Banco via driver nos dois runtimes (seed + auth); `:memory:` funciona.
- [x] `bun run typecheck` limpo.
- [x] README documenta Node **e** Bun e qualquer gerenciador.
- [ ] CI matrix (Bun + Node 22/24) verde — verificar no primeiro push (não executado localmente).

## Decisões resolvidas
1. **Driver Node:** `node:sqlite` (zero-dependência) — escolhido.
2. **`.env`:** `process.loadEnvFile()` (sem `dotenv`) — escolhido.
3. **Lockfile:** manter só `bun.lock` — escolhido.
4. **TS no Node:** `tsx` (dev/start/seed) em vez de build `tsc` — escolhido pelo custo dos imports sem extensão.
5. **Docker:** manter Bun; Node validado só no CI — escolhido.

## Riscos / pontos de atenção
- `node:sqlite` é experimental (aviso; API pode mudar). Mitigação: adaptador fino; trocar para `better-sqlite3` é pontual se necessário.
- `tsx` é dependência de dev; o lane Node roda TS via `tsx` (Docker continua Bun, sem impacto em produção).

## Fora de escopo
- Trocar Express/Swagger ou reescrever a aplicação.
- Suportar Node < 22.
- Publicar imagem Docker baseada em Node no GHCR.
- Migrar a extensão/site (não dependem de runtime de servidor).
