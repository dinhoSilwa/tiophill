# SPEC-005 — Pipeline CI/CD e empacotamento Docker

- **Status:** implementado e validado (build e execução Docker testados em 2026-11-28)
- **Prioridade:** alta (entrega/deploy)
- **Origem:** especificação de entrega fornecida pelo usuário em 2026-11-28
- **Depende de:** SPEC-001 (API)
- **Toca:** `Dockerfile`, `.dockerignore`, `docker-compose.yml`, `src/db/connection.ts` (seed), `src/index.ts` (`/health`), `src/middleware/cors.ts`, `.env.example`, `.github/workflows/ci.yml`, `.github/workflows/release.yml`, `README.md`

> Escopo fechado: implementar exatamente os itens abaixo. Itens não listados ficam fora.

---

## 1. Dockerfile (multi-stage, Bun)

**Arquivo:** `Dockerfile` na raiz.

**Estágio de build**
- Base: `oven/bun:1.3-slim`.
- Copiar `package.json` e o lockfile (`bun.lock` ou `bun.lockb`).
- `bun install --frozen-lockfile`.
- Copiar o restante do código.
- `bun run build`.

**Estágio de runtime**
- Base: `oven/bun:1.3-slim`.
- Copiar do build: `dist/`, `node_modules/`, `package.json` e os arquivos `data/nomes.json`, `data/cidades.json`, `data/bins.json`.
- Criar `/app/data-db` com owner `bun:bun`.
- `USER bun`.
- Env: `NODE_ENV=production`, `PORT=3000`, `DB_PATH=/app/data-db/app.db`, `TIOPHILL_DATA_DIR=/app/data`.
- `EXPOSE 3000`.
- `HEALTHCHECK` via `bun -e` chamando `http://localhost:3000/health`; intervalo 30s, timeout 5s, `start-period` 10s, `retries` 3.
- `CMD bun run dist/server.js`.

---

## 2. `.dockerignore`

**Arquivo:** `.dockerignore` na raiz.

Ignorar:
- `node_modules`
- `.git`
- `.github`
- `.env`, `.env.*` — **exceto** `.env.example`
- `dist`
- `coverage`
- `*.md`
- `.vscode`, `.idea`
- `data/app.db` e `data/app.db-*`; variantes `*.db`, `*.db-*`
- `extension/node_modules`

**Não ignorar:** `data/nomes.json`, `data/cidades.json`, `data/bins.json`.

---

## 3. `docker-compose.yml`

**Arquivo:** `docker-compose.yml` na raiz.

Serviço `api`:
- Imagem: `ghcr.io/SEU_USUARIO/tiophill:latest`.
- `container_name: tiophill`.
- Porta `3000:3000`.
- Volume nomeado `tiophill-data:/app/data-db` (read-write, obrigatório para WAL), declarado em `volumes:` com `name: tiophill-data` (DEC-030).
- Env: `NODE_ENV=production`, `PORT=3000`, `DB_PATH=/app/data-db/app.db`, `TIOPHILL_DATA_DIR=/app/data`.
  - `SEED_API_KEY` comentada.
  - `RATE_LIMIT_PER_S`, `RATE_LIMIT_BURST`, `TELEMETRY_DISABLED` comentadas.
- `read_only: true`.
- `tmpfs: /tmp`.
- `security_opt: no-new-privileges:true`.
- `cap_drop: ALL`.
- `restart: unless-stopped`.
- `healthcheck` via `bun -e` chamando `/health`; intervalo 30s, timeout 5s, `start_period` 10s, `retries` 3.
- `deploy.resources.limits.memory: 512M`.

---

## 4. Seed de API key (`src/db/connection.ts`)

- **`SEED_API_KEY` definida e não vazia:** `INSERT OR IGNORE` com essa chave. Se inseriu (`changes = 1`), emitir evento NDJSON `api_key.seeded` com `source: "env"`.
- **`SEED_API_KEY` ausente:** contar chaves em `api_keys`. Se zero:
  - gerar chave `tk_` + `randomBytes(24).toString("base64url")`;
  - inserir a chave (sem créditos — DEC-003);
  - emitir evento NDJSON `api_key.generated` com a chave e mensagem de aviso de exibição única.

---

## 5. Endpoint `/health`

**Arquivo:** `src/index.ts`.

- `GET /health` registrada **antes** do middleware de auth.
- Resposta: `{ "status": "ok", "uptime": <process.uptime()> }`.
- Sem auth e sem consumo de crédito.

---

## 6. CORS configurável por env (`src/middleware/cors.ts`)

- Ler `CORS_ORIGINS`, separar por vírgula, `trim`, remover vazios.
- Lista vazia → liberar todas as origens.
- Lista preenchida → permitir apenas origens listadas; rejeitar as demais.
- Permitir requisições **sem** header `Origin` (server-to-server).
- `allowedHeaders`: `content-type`, `x-api-key`, `idempotency-key`.
- `exposedHeaders`: `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`, `Retry-After`.

**`.env.example`:** adicionar `CORS_ORIGINS` vazia, com comentário do formato `chrome-extension://<ID>`.

---

## 7. `.github/workflows/ci.yml`

- **Trigger:** `push` em `main` e `pull_request`.
- **Job `test`** (`ubuntu-latest`):
  1. `actions/checkout@v4`
  2. `oven-sh/setup-bun@v2` com `bun-version: 1.3`
  3. `bun install --frozen-lockfile`
  4. `bun run typecheck`
  5. `bun test`
  6. `bun run build`

---

## 8. `.github/workflows/release.yml`

- **Trigger:** push de tags `v*`.
- **Permissões:** global `contents: read`, `packages: write`; o job `extension` sobrescreve com `contents: write`.
- **Job `docker`** (`ubuntu-latest`):
  1. `actions/checkout@v4`
  2. `docker/setup-buildx-action@v3`
  3. `docker/login-action@v3` — registry `ghcr.io`, username `${{ github.actor }}`, password `${{ secrets.GITHUB_TOKEN }}`
  4. `docker/metadata-action@v5` — imagem `ghcr.io/${{ github.repository }}`; tags semver `{{version}}`, semver `{{major}}.{{minor}}` e `latest`
  5. `docker/build-push-action@v6` — `context: .`, `push: true`, tags/labels do metadata, `cache-from: type=gha`, `cache-to: type=gha,mode=max`
- **Job `extension`** (`ubuntu-latest`, job-level `contents: write`):
  1. `actions/checkout@v4`
  2. `zip -r tiophill-extension.zip extension` — empacota a pasta `extension/` (com `manifest.json` na raiz do diretório), para o sideload via "Carregar sem compactação".
  3. `softprops/action-gh-release@v2` publica o asset `tiophill-extension.zip` no Release da tag.
- **Asset estável:** site e README apontam para `https://github.com/dinhoSilwa/tiophill/releases/latest/download/tiophill-extension.zip`; por isso o nome do asset é fixo. O site também linka a página de releases (`/releases/latest`). O download só funciona depois que existir um Release com esse asset (a partir da primeira tag `v*` que rodar o workflow). Não há binário no repositório.

---

## 9. Badges no README

No topo, abaixo do título:
- CI: `actions/workflows/ci.yml/badge.svg`, link para o workflow.
- GHCR: `img.shields.io/badge/ghcr.io-tiophill-blue`, link para a página do pacote.

---

## 10. README — seção "Rodando com Docker"

Conteúdo obrigatório:

- **Docker Compose:** criar diretório, baixar `docker-compose.yml` via `curl`, `docker compose up -d`, extrair a chave gerada com `docker logs tiophill | grep api_key.generated`. Nota: chave exibida uma única vez; banco persiste em `./data-db`.
- **Alternativa `docker run`:** com `-v`, `--read-only`, `--tmpfs /tmp`, `--security-opt no-new-privileges:true`, `--cap-drop ALL`.
- **Tabela de env de produção:** `SEED_API_KEY`, `CORS_ORIGINS`, `DB_PATH`, `RATE_LIMIT_PER_S`, `RATE_LIMIT_BURST`.
- **Extensão:** apontar para `http://localhost:3000/v1` e nota para adicionar a origem da extensão em `CORS_ORIGINS`.

---

## 11. Procedimento operacional (uma vez)

- Tornar o pacote GHCR público após o primeiro push (Packages → Package settings → Change visibility → Public).
- Criar a tag `v1.0.0` e fazer push para disparar o primeiro build.

---

## Estado da implementação

| Item | Implementação |
|---|---|
| Dockerfile / imagem | `Dockerfile` multi-stage (§1) |
| `.dockerignore` | criado (§2) |
| `docker-compose.yml` | criado (§3) |
| Seed | `seedApiKey` em `src/db/connection.ts`: `SEED_API_KEY` + `INSERT OR IGNORE` com evento; senão `tk_…` em banco vazio (§4, DEC-027) |
| Créditos | **não existem** — seed não grava créditos (DEC-003) |
| `/health` | `src/index.ts`, antes do auth (§5) |
| CORS | `createCors` com `CORS_ORIGINS`, headers expostos e `403 CORS_FORBIDDEN` (§6) |
| CI | `.github/workflows/ci.yml` (§7) |
| Release GHCR | `.github/workflows/release.yml` (§8) |
| Release extensão (.zip) | job `extension` no `release.yml`; asset `tiophill-extension.zip` no Release (§8) |
| README Docker | badges + seção "Rodando com Docker" (§10) |

## Conflitos e pendências

1. **Créditos — resolvido:** projeto sem créditos (DEC-003); a coluna não existe e não foi reintroduzida.
2. **Default `dev-key-123` — resolvido:** o seed não tem mais default; insere `SEED_API_KEY` ou gera `tk_…` em banco vazio. O `.env.example` mantém `dev-key-123` em dev e os testes definem `SEED_API_KEY` explicitamente.
3. **Owner da imagem — resolvido:** `ghcr.io/dinhosilwa/tiophill` (minúsculo, conforme GHCR).
4. **`${{ github.repository }}` — resolvido:** o release calcula `${GITHUB_REPOSITORY,,}` antes do metadata para garantir minúsculas.
5. **Healthcheck — resolvido:** `GET /health` entregue junto.
6. **Validação Docker — resolvido:** `docker build` concluído e container executado com `--read-only`, `--tmpfs /tmp`, `no-new-privileges`, `cap_drop ALL` e volume nomeado; `/health` 200, chave `tk_` persistiu após restart e o healthcheck ficou `healthy`. Em 2026-11-28 o deploy no Dokploy revelou que o bind mount `./data-db` nasce `root:root` e quebra o uid 1000 sob `read_only` (`SQLITE_CANTOPEN`); corrigido trocando para o named volume `tiophill-data` (DEC-030).
7. **Origem não listada — definido:** `403 CORS_FORBIDDEN` com o envelope de erro padrão.
8. **`.dockerignore` com `*.md`:** README fora da imagem (conforme especificado); não afeta runtime.

## Critérios de aceite

- [x] `docker build` conclui usando `oven/bun:1.3-slim` e `bun install --frozen-lockfile`.
- [x] Container sobe com `read_only`, `tmpfs /tmp`, `cap_drop ALL` e grava SQLite/WAL em `/app/data-db` (chave persistiu após restart).
- [x] `GET /health` responde 200 sem `x-api-key` (teste automatizado).
- [x] Sem `SEED_API_KEY` e banco vazio: uma chave `tk_…` é criada e logada **uma vez**; restart não recria (teste automatizado).
- [x] Com `SEED_API_KEY`: chave inserida (se nova) e evento `api_key.seeded` (`source: "env"`) — caminho exercitado por toda a suíte.
- [x] CORS: origem listada recebe `Access-Control-Allow-Origin`; não listada → `403`; sem `Origin` passa; headers expostos presentes (teste automatizado).
- [ ] CI roda em push/PR: typecheck, test e build verdes — **só executa após push/PR** (localmente: `typecheck`, `test` e `build` verdes).
- [ ] Tag `v*` publica imagem no GHCR com tags semver + `latest` e cache GHA — **só executa com tag**.
- [x] README tem badges e a seção "Rodando com Docker" com os comandos e a tabela de env.

## Fora de escopo

- Orquestração além do Compose (Kubernetes, Swarm), TLS/proxy reverso, escaneamento de imagem, assinatura de imagem, deploy em cloud.
