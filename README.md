<p align="center">
  <img src="tiophilllogo.png" width="128" alt="tiophill" />
</p>

<h1 align="center">tiophill</h1>

<p align="center">
  <a href="https://github.com/dinhoSilwa/tiophill/actions/workflows/ci.yml"><img src="https://github.com/dinhoSilwa/tiophill/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="https://github.com/dinhoSilwa/tiophill/pkgs/container/tiophill"><img src="https://img.shields.io/badge/ghcr.io-tiophill-blue" alt="GHCR" /></a>
</p>

<p align="center">
  API de geração e validação de dados sintéticos brasileiros (CPF, CNPJ, pessoas e cartões) + extensão do Chrome que preenche formulários com esses dados.
</p>

> **Dados 100% sintéticos.** Gerados por algoritmos de dígito verificador (CPF/CNPJ) e Luhn (cartões). Não correspondem a pessoas, empresas ou cartões reais. Use apenas em testes e desenvolvimento.

## Requisitos

- **Node.js 22+** (recomendado 24) **ou** **Bun 1.3+** — a API roda nos dois runtimes. O SQLite usa `node:sqlite` no Node (experimental; emite um aviso) e `bun:sqlite` no Bun.
- Qualquer gerenciador de pacotes: **npm**, **yarn**, **pnpm** ou **bun**.
- Chrome ou Edge (para a extensão)

## Instalação

Instale com o gerenciador que preferir:

```bash
bun install            # ou: npm install / yarn / pnpm install
cp .env.example .env   # opcional — Bun e Node carregam o .env automaticamente
```

## Rodando

Os comandos têm dois "lanes"; escolha conforme o runtime. `test` e `typecheck` são os mesmos em ambos.

| Tarefa | Bun | Node |
|---|---|---|
| Dev (watch) | `bun run dev` | `npm run dev:node` |
| Start | `bun run start` | `npm run start:node` |
| Build (bundle para Docker) | `bun run build` | — |
| Seed | `bun run seed` | `npm run seed:node` |
| Testes (vitest) | `bun run test` | `npm test` |
| Tipos | `bun run typecheck` | `npm run typecheck` |

Em ambos, o servidor sobe em `http://localhost:3000` (Swagger em `/docs`).

## Configuração (variáveis de ambiente)

O projeto segue 12-factor: tudo vem de variáveis de ambiente. Copie `.env.example` para `.env` e ajuste. O Bun carrega o `.env` automaticamente; no Node, o servidor carrega via `process.loadEnvFile()` — sem `dotenv`.

| Variável | Padrão | Descrição |
|---|---|---|
| `PORT` | `3000` | Porta do servidor HTTP |
| `DB_PATH` | `data/app.db` | Caminho do SQLite (WAL). Use `:memory:` para efêmero |
| `SEED_API_KEY` | *(vazio)* | Chave semeada no boot; se ausente e o banco estiver vazio, gera uma `tk_…` (o `.env.example` sugere `dev-key-123` em dev) |
| `CORS_ORIGINS` | *(vazio = todas)* | Origens permitidas, separadas por vírgula (ex.: `chrome-extension://<ID>`) |
| `RATE_LIMIT_PER_S` | `10` | Tokens por segundo (por chave) |
| `RATE_LIMIT_BURST` | `30` | Burst do token bucket |
| `TIOPHILL_DATA_DIR` | `data` | Diretório dos JSONs (nomes/cidades/bins) |
| `TELEMETRY_DISABLED` | *(desligado)* | `1` desliga a telemetria NDJSON |

## Autenticação

Todas as rotas `/v1` exigem o header `x-api-key`.

No boot, o seed decide a chave em duas etapas:

- **`SEED_API_KEY` definida:** insere a chave (`INSERT OR IGNORE`) e emite o evento `api_key.seeded` quando ela é nova. O `.env.example` sugere `dev-key-123` para desenvolvimento.
- **`SEED_API_KEY` ausente/vazia:** se o banco não tiver nenhuma chave, gera uma `tk_…`, insere e loga **uma única vez** (evento `api_key.generated`). Reiniciar não recria.

Para usar outra chave:

```bash
# 1) semeando no boot
SEED_API_KEY=minha-chave-secreta bun run dev

# 2) ou inserindo direto no banco (reinicie o servidor depois)
bun -e "import {Database} from 'bun:sqlite'; const db=new Database('data/app.db'); db.prepare('INSERT OR IGNORE INTO api_keys (key) VALUES (?)').run('minha-chave-secreta'); db.close();"
```

> Chaves antigas permanecem válidas. O cache de chaves é carregado no boot — reinicie após alterar o banco.

```bash
curl -H "x-api-key: dev-key-123" http://localhost:3000/v1/cpf
```

## Endpoints (base `/v1`)

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/cpf` | Gera um CPF válido com estado de origem |
| `GET` | `/cnpj` | Gera um CNPJ válido (`format=alpha\|legacy`, `filial=true\|false`; padrão alpha/matriz) |
| `GET` | `/pessoas` | Gera uma pessoa sintética completa (nome, CPF, RG, nascimento, endereço, contatos) |
| `GET` | `/cartao-credito` | Gera um cartão com BIN por bandeira (`bandeira=visa\|mastercard\|amex\|elo\|hipercard`) |
| `POST` | `/cpf/validar` | Valida um CPF (formato + dígito verificador). Body: `{ "cpf": "..." }` |
| `POST` | `/cnpj/validar` | Valida um CNPJ (alfa ou legado). Body: `{ "cnpj": "..." }` |

### Exemplos

```bash
BASE=http://localhost:3000/v1
KEY=dev-key-123

curl -H "x-api-key: $KEY" "$BASE/cpf"
curl -H "x-api-key: $KEY" "$BASE/cnpj?format=legacy&filial=true"
curl -H "x-api-key: $KEY" "$BASE/pessoas"
curl -H "x-api-key: $KEY" "$BASE/cartao-credito?bandeira=mastercard"

curl -X POST -H "x-api-key: $KEY" -H "content-type: application/json" \
  -d '{"cpf":"529.982.247-25"}' "$BASE/cpf/validar"

curl -X POST -H "x-api-key: $KEY" -H "content-type: application/json" \
  -d '{"cnpj":"12.ABC.345/01DE-35"}' "$BASE/cnpj/validar"
```

### Formato de erro

```json
{ "error": { "code": "INVALID_API_KEY", "message": "Chave de API inválida." } }
```

## Rate limit

Token bucket em memória, por API key. Padrão de 10 tokens/s com burst de 30, configurável por `RATE_LIMIT_PER_S` / `RATE_LIMIT_BURST`. Respostas incluem `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`; em `429` inclui `Retry-After`.

## Idempotência

As rotas `POST /validar` aceitam o header opcional `Idempotency-Key`. A resposta é cacheada por 24h por chave+rota, permitindo repetir a chamada sem reprocessar.

## Documentação da API

- Swagger UI: `http://localhost:3000/docs`
- Especificação OpenAPI: `http://localhost:3000/openapi.json`
- Health check: `GET /health` → `{ "status": "ok", "uptime": 12.34 }` (sem auth e sem rate limit)

## Telemetria

Eventos em NDJSON no `stdout`: `request.completed`, `auth.failed`, `rate_limit.exceeded`, `api_key.seeded` e `api_key.generated`. Desligue com `TELEMETRY_DISABLED=1`.

A API key **nunca** é registrada: os eventos usam um fingerprint (`apiKeyFingerprint`, SHA-256 truncado). A única exceção é `api_key.generated`, que mostra a chave uma única vez no boot para você capturá-la.

## Rodando com Docker

Imagem multi-stage sobre `oven/bun:1.3-slim`, publicada no GHCR quando uma tag `v*` é enviada.

### Docker Compose

```bash
mkdir tiophill && cd tiophill
curl -fsSLO https://raw.githubusercontent.com/dinhoSilwa/tiophill/main/docker-compose.yml
docker compose up -d
docker logs tiophill | grep api_key.generated
```

A chave `tk_…` é exibida **uma única vez**; o banco fica no volume nomeado `tiophill-data` e sobrevive a restarts e redeploys. Para definir a chave você mesmo, descomente `SEED_API_KEY` no `docker-compose.yml`.

A porta 3000 é publicada só em `127.0.0.1`. Em produção, exponha a API via proxy com HTTPS (ex.: domínio + Let's Encrypt do Dokploy), nunca direto pela internet — o header `x-api-key` precisa trafegar cifrado.

### Alternativa: docker run

```bash
docker run -d --name tiophill \
  -p 3000:3000 \
  -v tiophill-data:/app/data-db \
  --read-only --tmpfs /tmp \
  --security-opt no-new-privileges:true \
  --cap-drop ALL \
  ghcr.io/dinhosilwa/tiophill:latest
```

### Variáveis de produção

| Variável | Padrão | Descrição |
|---|---|---|
| `SEED_API_KEY` | *(vazio)* | Chave semeada no boot; ausente e banco vazio → gera `tk_…` |
| `CORS_ORIGINS` | *(vazio = todas)* | Origens permitidas, separadas por vírgula |
| `DB_PATH` | `/app/data-db/app.db` | SQLite (WAL) no volume persistente |
| `RATE_LIMIT_PER_S` | `10` | Tokens/s por chave |
| `RATE_LIMIT_BURST` | `30` | Burst do bucket |

Para usar a extensão com o container, aponte a URL do backend para `http://localhost:3000/v1` e, se `CORS_ORIGINS` estiver definido, inclua a origem `chrome-extension://<ID>`.

### Persistência e backup

O banco SQLite fica no volume nomeado `tiophill-data` (não em uma pasta do host), então sobrevive a restarts e redeploys sem exigir ajuste de permissões.

```bash
docker volume inspect tiophill-data

# backup
docker run --rm -v tiophill-data:/data -v "$PWD:/backup" busybox \
  tar czf /backup/tiophill-data.tgz -C /data .
```

### Solução de problemas: `SQLITE_CANTOPEN`

Em hosts orquestrados (ex.: Dokploy), um **bind mount** como `./data-db` é criado como `root:root`. Como o container roda como `bun` (uid 1000) com `read_only: true`, ele não consegue criar o banco e entra em crash loop (`unable to open database file`). Por isso o padrão aqui é o **named volume** `tiophill-data`, cujo ownership é herdado da imagem (`bun:bun`).

Se você optar por bind mount mesmo assim, ajuste o dono antes de subir: `chown -R 1000:1000 ./data-db`.

No Dokploy: atualize o compose no repositório, faça o redeploy e deixe o campo **Volumes / Mounts** vazio — o volume é declarado no próprio compose. Confirme com `docker logs tiophill` (sem `SQLITE_CANTOPEN`) e `curl -fsS http://localhost:3000/health`.

## Extensão do Chrome

Extensão em Manifest V3 na pasta [`extension/`](extension). Ela identifica os campos do formulário, pede os dados ao backend e preenche a página.

### Instalar (sideload, sem Web Store)

Baixe o pacote mais recente e descompacte, ou use a pasta `extension/` do repositório:

1. [Baixar extensão (.zip)](https://github.com/dinhoSilwa/tiophill/releases/latest/download/tiophill-extension.zip) e descompacte. Todas as versões ficam na [página de releases](https://github.com/dinhoSilwa/tiophill/releases).
2. `chrome://extensions` → ative o **Modo do desenvolvedor**.
3. **Carregar sem compactação** → selecione a pasta `extension/` (do zip extraído ou do repositório).

### Configurar

Clique no ícone → **Configurar API key**:

- **API key:** `dev-key-123` (sugerida pelo `.env.example`; em Docker/banco novo, use a chave `tk_…` logada no boot)
- **URL do backend:** `http://localhost:3000/v1` (o `/v1` é adicionado automaticamente se faltar)

A chave é salva apenas localmente em `chrome.storage.local` (nunca é hardcoded).

### Usar

Abra um formulário, clique no ícone da extensão e em **Preencher formulário**. A extensão detecta campos de **CPF, nome (completo/primeiro/sobrenome), e-mail, telefone, data de nascimento, CEP, logradouro, número, complemento, bairro, cidade e UF**, buscando uma pessoa coerente em `/v1/pessoas` e preenchendo via setter nativo + eventos `input`/`change` (compatível com React/Vue). Para testar, sirva a página [`demo/cadastro.html`](demo/cadastro.html) localmente (ex.: `npx serve .` e abra `/demo/cadastro.html`). Campos de cartão e CNPJ também são reconhecidos (classificados), mas ainda não são preenchidos.

### Histórico e painel

Cada preenchimento bem-sucedido é registrado localmente (`chrome.storage.local`, retenção padrão de 500 eventos). Clique em **Abrir painel** no popup — ou em **Opções → abrir painel de preenchimentos** — para abrir `chrome-extension://<ID>/dashboard.html` com:

- KPIs (formulários, campos, sites distintos e último preenchimento) e gráfico dos últimos 14 dias;
- histórico agrupado por dia, com detalhe campo a campo (`label → valor`);
- busca, filtro por site, **Exportar JSON** e **Limpar histórico** (com confirmação);
- toggle **Guardar valores** (**ligado** por padrão; desligado grava só os nomes dos campos) e retenção configurável (padrão 500, até 2000 eventos).

Tudo fica no seu navegador — o histórico nunca é enviado à API e some se a extensão for removida.

## Estrutura do projeto

```
src/
  server.ts            # bootstrap HTTP (carrega .env)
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
  types/               # augmentação do Express
  utils/               # random, text, fingerprint
tests/                 # api, generators, security, history (vitest)
scripts/seed.ts        # cria o banco e semeia a chave
extension/             # extensão Chrome (MV3: popup, dashboard, options, history)
demo/cadastro.html     # página de teste para a extensão
site/                  # landing page (design system pixel-retrô)
.spec/                 # segundo cérebro SDD (contexto, decisões, specs, backlog)
vitest.config.ts       # configuração do vitest
data/                  # nomes.json, cidades.json, bins.json + app.db (WAL)
Dockerfile             # imagem multi-stage (Bun)
docker-compose.yml     # execução endurecida (read-only, cap-drop ALL)
.github/workflows/     # CI (matrix Bun + Node) e release para o GHCR
```

## Aviso de uso

Dados sintéticos para **testes e desenvolvimento**. Não utilize para se passar por outra pessoa, burlar verificações de identidade ou qualquer finalidade fraudulenta.
