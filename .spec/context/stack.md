# Contexto — Stack e arquitetura

- **Status:** implementado
- **Atualizado:** 2026-11-28

## Ferramentas

| Camada | Tecnologia |
|---|---|
| Runtime/PM/testes | **Node 22+ ou Bun 1.3+** · **vitest** (qualquer PM) |
| HTTP | **Express 4** |
| Linguagem | **TypeScript** strict, ESM |
| Documentação | `swagger-jsdoc` + `swagger-ui-express` |
| Banco | SQLite (WAL) via driver plugável (`bun:sqlite` / `node:sqlite`) |
| Extensão | Chrome/Edge **Manifest V3** (HTML/CSS/JS puro) |
| Site | HTML + **CSS puro** (design system em `site/styles`) |
| Ícones | PowerShell `System.Drawing` (geração pontual) |

## Comandos

```bash
bun install
bun run dev        # watch em http://localhost:3000 (Swagger em /docs e /openapi.json)
bun run start      # sem watch
bun run build      # bundle em dist/ (target Bun)
bun run seed       # cria o banco e semeia a chave (SEED_API_KEY ou tk_ gerada)
bun run test       # testes (vitest)
bun run typecheck  # tsc --noEmit
docker build -t tiophill:local .   # imagem multi-stage
docker compose up -d               # execução endurecida
```

## Estrutura do repositório

```
src/
  server.ts            # bootstrap HTTP (porta via env)
  env.ts               # carrega .env no Node (no-op no Bun)
  index.ts             # createApp: middlewares e rotas
  docs.ts              # OpenAPI (swagger-jsdoc)
  data.ts              # carrega nomes/cidades/bins
  errors.ts            # AppError
  telemetry.ts         # NDJSON no stdout
  cache/               # apiKeys (memória) e idempotency
  db/driver.ts         # driver SQLite (bun:sqlite / node:sqlite)
  db/connection.ts     # abre o banco (WAL) + schema/seed
  generators/          # cpf, cnpj, cartao, pessoa
  validators/          # cpf, cnpj
  middleware/          # auth, cors, rateLimit, requestLogger, error
  routes/              # cpf, cnpj, pessoas, cartao, validar
  types/               # augmentação do Express (req.apiKey, req.requestId)
  utils/               # random, text
tests/                 # api.test.ts, generators.test.ts
scripts/seed.ts        # cria banco e semeia a chave
extension/             # extensão Chrome (MV3)
demo/cadastro.html     # formulário de demonstração
site/                  # landing + design system (styles/, assets/)
data/                  # nomes.json, cidades.json, bins.json + app.db (WAL)
.spec/                 # segundo cérebro (este diretório)
Dockerfile             # build multi-stage + runtime Bun
docker-compose.yml     # execução endurecida
.github/workflows/     # ci.yml + release.yml (GHCR)
tiophilllogo.png       # retrato original (fonte dos ícones)
```

## Pipeline HTTP (a ordem importa)

```
express.json (limite 16kb)
→ requestLogger   (requestId; emite request.completed; loga req.apiKey?.key ?? null)
→ cors            (OPTIONS responde 204 ANTES do auth; allowlist CORS_ORIGINS)
→ /health         (sem auth, sem rate limit)
→ /openapi.json + /docs
→ /v1
    → auth        (x-api-key)
    → rateLimit   (token bucket por chave)
    → routers
→ notFound
→ errorHandler
```

Observações que já causaram bug:

- O **CORS precisa vir antes do auth**. O browser não envia `x-api-key` no preflight; autenticar `OPTIONS` retornava 401 (DEC-007).
- O `requestLogger` roda antes do auth, então em requisições 401 o campo `apiKey` do log sai `null` — é esperado.
- `auth.failed` registra `reason` e `keyLength`, **nunca a chave** (DEC-011).

## Banco de dados

```sql
CREATE TABLE IF NOT EXISTS api_keys (
  key        TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
```

- PRAGMAs: `journal_mode=WAL`, `synchronous=NORMAL`, `foreign_keys=ON`.
- **Nenhum dado gerado é persistido**; o banco só guarda API keys.
- `ApiKeyCache` carrega as chaves em memória no boot (sem SQL por requisição). Inserir chave direto no banco exige **reiniciar** o servidor.
- `seedApiKey` (DEC-027): com `SEED_API_KEY` faz `INSERT OR IGNORE` e emite `api_key.seeded`; sem ela e com banco vazio gera `tk_…`, insere e emite `api_key.generated` (exibida uma única vez). Não sobrescreve nem invalida chaves antigas.

## Configuração (env)

| Variável | Padrão | Efeito |
|---|---|---|
| `PORT` | `3000` | Porta HTTP |
| `DB_PATH` | `data/app.db` | SQLite (WAL); `:memory:` para efêmero |
| `SEED_API_KEY` | *(vazio)* | Chave semeada; ausente + banco vazio → gera `tk_…` (`.env.example` sugere `dev-key-123`) |
| `CORS_ORIGINS` | *(vazio = todas)* | Origens permitidas, separadas por vírgula |
| `RATE_LIMIT_PER_S` | `10` | Tokens/s por chave |
| `RATE_LIMIT_BURST` | `30` | Burst do bucket |
| `TIOPHILL_DATA_DIR` | `data` | Diretório dos JSONs |
| `TELEMETRY_DISABLED` | *(desligado)* | `1` desliga NDJSON |

O Bun carrega `.env` automaticamente; `.env.example` documenta as variáveis.

## Testes e validação

- `tests/api.test.ts` e `tests/generators.test.ts` — 25 testes em `bun test`.
- `bun run typecheck` sem erros; `bun run build` gera `dist/server.js`.
- A extensão **não** tem testes automatizados; a validação foi de sintaxe/manifest, não de UI no navegador.
- Docker: `docker build` concluído e container validado com read-only, tmpfs, cap-drop e volume; `/health` e healthcheck ok (BL-17).

## Extensão (resumo)

- Sem service worker: o **popup** orquestra; o content script é injetado sob demanda.
- Permissões: `activeTab`, `scripting`, `storage`.
- Hosts: `http://localhost:3000/*`, `http://127.0.0.1:3000/*`.
- Detalhes em [../specs/extension.md](../specs/extension.md).

## Site (resumo)

- Camadas CSS: `tokens.css` → `base.css` → `components.css`, carregadas por `site/index.html`.
- Google Fonts: **Space Mono** (texto/títulos) + **Pixelify Sans** (decorativo).
- Detalhes em [../specs/site.md](../specs/site.md).

## Dados

- `data/nomes.json` (primeiros/sobrenomes), `data/cidades.json` (cidade, UF, DDD, prefixo de CEP, bairros), `data/bins.json` (BIN, comprimento, CVV por bandeira).
- Caminho configurável por `TIOPHILL_DATA_DIR`.

## Git

- Remote: `https://github.com/dinhoSilwa/tiophill.git`
- Branch: `main`
- Mensagens no padrão convencional (`feat`, `fix`, `docs`, `chore`).
- Commits recentes: `6e9bc4e` (site), `6cced27` (demo), `0d15f95` (README), `4c06034` (ícone/env), `7bffff2` (CORS), `25f8a68` (extensão), `b0871b9` (API).
