# HO-006 — Handoff de 2026-11-28 (portabilidade Node + Bun)

- **Autor:** sessão Claude Code
- **Estado:** SPEC-006/DEC-034 implementadas — a API e os testes rodam em **Node ≥ 22** e **Bun ≥ 1.3**, com qualquer gerenciador (npm/yarn/pnpm/bun). Bun virou caminho rápido opcional. **Falta verificar o CI matrix no primeiro push.**
- **Como retomar:** ler `../README.md` → este handoff → [../specs/runtime-portability.md](../specs/runtime-portability.md) e DEC-034.

## O que foi feito

1. **Driver SQLite plugável — `src/db/driver.ts` (novo):** interface `DB`/`DriverStatement`; `openDatabase()` escolhe `bun:sqlite` (`Database`) quando `globalThis.Bun` existe, senão `node:sqlite` (`DatabaseSync`), via `createRequire` dinâmico (evita resolução do módulo do outro runtime). `src/db/connection.ts` usa o driver e reexporta `type DB`.
2. **Testes → `vitest`:** os 4 arquivos trocaram `bun:test` por `vitest`; `vitest.config.ts` novo. **39 testes** verdes em Node e via `bun run test`.
3. **Lane Node via `tsx`:** scripts `dev:node`, `start:node`, `seed:node`. Decidiu-se **não** fazer build `tsc`→`node dist` porque o código tem ~49 imports relativos sem extensão (Node ESM exigiria `.js`); `tsx` cobre TS+ESM sem churn. `build` continua `bun build --target bun` (Docker).
4. **`.env` portátil — `src/env.ts` (novo):** `process.loadEnvFile()` no Node (no-op no Bun), importado primeiro em `server.ts` e `scripts/seed.ts`. Sem `dotenv`.
5. **`package.json`:** `test` = `vitest run`, `test:watch` = `vitest`, lanes `*:node`; devDeps `tsx` e `vitest`. `bun.lock` regerado.
6. **CI — `.github/workflows/ci.yml`:** job `bun` (typecheck, `bun run test`, `build`, smoke do `dist`) + job `node` (matrix **22/24**: `npm install`, `npm run typecheck`, `npm test`, smoke via `npm run start:node` + `/health` + `/v1/cpf` 200).
7. **Docs:** `README.md` (Requisitos/Instalação/Rodando com Node+Bun e qualquer PM; árvore do projeto corrigida — `demo/`, `site/`, `.spec/`, testes reais; demo citada; toggle/retenção ajustados), `.env.example`, `.spec` (SPEC-006, DEC-034, stack, backlog, índices).

## Verificação (local)

- `bun run typecheck` → limpo.
- `npm test` e `node_modules/.bin/vitest run` (Node 24) → **39/39**.
- `bun run test` → **39/39**.
- Node via `tsx`: `/health` 200, `/v1/cpf` sem chave 401 e com chave 200 (node:sqlite).
- Bun: `bun src/server.ts` e `bun dist/server.js` → `/health` 200 e `/v1/cpf` 200 (bun:sqlite).
- `bun run build` → bundle ok.
- **Pendente:** confirmar o job `node` (matrix 22/24) verde no GitHub Actions após o push.

## Pendências / próximos passos

- **BL-19:** verificar o CI matrix no Actions; se o Node 22 reclamar de `node:sqlite` (flag experimental), ajustar para `node-version: 24` ou setar `NODE_OPTIONS=--experimental-sqlite` só no 22.
- Opcional: atualizar o **site** (`site/index.html`) — o quickstart ainda diz "instale com Bun"; agora vale citar npm/Node.
- Seguem abertos: BL-03 (QA da extensão no Chrome), BL-04/BL-05 (cartão/CNPJ), BL-07 (UI pixel-retrô do popup).
