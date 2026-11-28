<p align="center">
  <img src="tiophilllogo.png" width="128" alt="tiophill" />
</p>

<h1 align="center">tiophill</h1>

<p align="center">
  API de geração e validação de dados sintéticos brasileiros (CPF, CNPJ, pessoas e cartões) + extensão do Chrome que preenche formulários com esses dados.
</p>

> **Dados 100% sintéticos.** Gerados por algoritmos de dígito verificador (CPF/CNPJ) e Luhn (cartões). Não correspondem a pessoas, empresas ou cartões reais. Use apenas em testes e desenvolvimento.

## Requisitos

- [Bun](https://bun.sh) 1.3+ (runtime, package manager e test runner)
- Chrome ou Edge (para a extensão)

## Instalação

```bash
bun install
cp .env.example .env   # opcional — o Bun carrega o .env automaticamente
```

## Rodando

```bash
bun run dev        # watch em http://localhost:3000 (Swagger em /docs)
bun run start      # sem watch
bun run build      # bundle em dist/ (target Bun)
bun run seed       # cria o banco e semeia a API key de desenvolvimento
bun test           # testes (bun:test)
bun run typecheck  # checagem de tipos (tsc --noEmit)
```

## Configuração (variáveis de ambiente)

O projeto segue 12-factor: tudo vem de variáveis de ambiente. Copy `.env.example` para `.env` e ajuste. O Bun lê o `.env` sozinho (não precisa de `dotenv`).

| Variável | Padrão | Descrição |
|---|---|---|
| `PORT` | `3000` | Porta do servidor HTTP |
| `DB_PATH` | `data/app.db` | Caminho do SQLite (WAL). Use `:memory:` para efêmero |
| `SEED_API_KEY` | `dev-key-123` | Chave semeada no boot |
| `RATE_LIMIT_PER_S` | `10` | Tokens por segundo (por chave) |
| `RATE_LIMIT_BURST` | `30` | Burst do token bucket |
| `TIOPHILL_DATA_DIR` | `data` | Diretório dos JSONs (nomes/cidades/bins) |
| `TELEMETRY_DISABLED` | *(desligado)* | `1` desliga a telemetria NDJSON |

## Autenticação

Todas as rotas `/v1` exigem o header `x-api-key`.

No boot, a chave `dev-key-123` é semeada automaticamente (`SEED_API_KEY`). Ela fica no banco, em `data/app.db`, na tabela `api_keys`.

Para usar outra chave:

```bash
# 1) semeando no boot
SEED_API_KEY=minha-chave-secreta bun run dev

# 2) ou inserindo direto no banco (reinicie o servidor depois)
bun -e "import {Database} from 'bun:sqlite'; const db=new Database('data/app.db'); db.prepare('INSERT OR IGNORE INTO api_keys (key) VALUES (?)').run('minha-chave-secreta'); db.close();"
```

> `SEED_API_KEY` só **insere** se a chave não existir. Chaves antigas permanecem válidas. O cache de chaves é carregado no boot — reinicie após alterar o banco.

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

## Telemetria

Eventos em NDJSON no `stdout`: `request.completed`, `auth.failed` e `rate_limit.exceeded`. Desligue com `TELEMETRY_DISABLED=1`.

## Extensão do Chrome

Extensão em Manifest V3 na pasta [`extension/`](extension). Ela identifica os campos do formulário, pede os dados ao backend e preenche a página.

### Instalar (sideload, sem Web Store)

1. `chrome://extensions` → ative o **Modo do desenvolvedor**.
2. **Carregar sem compactação** → selecione a pasta `extension/`.

### Configurar

Clique no ícone → **Configurar API key**:

- **API key:** `dev-key-123` (a chave semeada pelo backend)
- **URL do backend:** `http://localhost:3000/v1`

A chave é salva apenas localmente em `chrome.storage.local` (nunca é hardcoded).

### Usar

Abra um formulário, clique no ícone da extensão e em **Preencher formulário**. A extensão detecta campos de **CPF, nome (completo/primeiro/sobrenome), e-mail, telefone, data de nascimento, CEP, logradouro, número, complemento, bairro, cidade e UF**, buscando uma pessoa coerente em `/v1/pessoas` e preenchendo via setter nativo + eventos `input`/`change` (compatível com React/Vue).

## Estrutura do projeto

```
src/
  server.ts            # bootstrap HTTP
  index.ts             # createApp: middlewares e rotas
  docs.ts              # OpenAPI (swagger-jsdoc)
  data.ts              # carrega nomes/cidades/bins
  errors.ts            # AppError
  telemetry.ts         # NDJSON no stdout
  cache/               # apiKeys (memória) e idempotency
  db/connection.ts     # bun:sqlite + WAL + schema/seed
  generators/          # cpf, cnpj, cartao, pessoa
  validators/          # cpf, cnpj
  middleware/          # auth, cors, rateLimit, requestLogger, error
  routes/              # cpf, cnpj, pessoas, cartao, validar
  types/               # augmentação do Express
  utils/               # random, text
tests/                 # api.test.ts, generators.test.ts
scripts/seed.ts        # cria o banco e semeia a chave
extension/             # extensão Chrome (MV3)
data/                  # nomes.json, cidades.json, bins.json + app.db (WAL)
```

## Aviso de uso

Dados sintéticos para **testes e desenvolvimento**. Não utilize para se passar por outra pessoa, burlar verificações de identidade ou qualquer finalidade fraudulenta.
