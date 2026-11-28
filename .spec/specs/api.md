# SPEC — API v1 de dados sintéticos

- **ID:** SPEC-001 · **Status:** implementado · **Atualizado:** 2026-11-28
- **Código:** `src/index.ts`, `src/routes/*`, `src/generators/*`, `src/validators/*`, `src/middleware/*`, `src/db/connection.ts`

## Objetivo

Gerar e validar dados sintéticos brasileiros (CPF, CNPJ, pessoas e cartões) via HTTP, com autenticação por API key, rate limit, idempotência e documentação OpenAPI.

## Requisitos funcionais

| ID | Requisito |
|---|---|
| RF-API-01 | Gerar CPF válido com estado de origem e região fiscal |
| RF-API-02 | Gerar CNPJ válido, legado ou alfanumérico, matriz ou filial |
| RF-API-03 | Gerar pessoa sintética coerente (documentos, nascimento, endereço, contatos) |
| RF-API-04 | Gerar cartão por bandeira com DV Luhn |
| RF-API-05 | Validar CPF por formato e dígito verificador |
| RF-API-06 | Validar CNPJ (legado/alfa) por formato e dígito verificador |
| RF-API-07 | Exigir `x-api-key` em `/v1` |
| RF-API-08 | Aplicar rate limit por chave e idempotência nos validadores |
| RF-API-09 | Expor OpenAPI e Swagger UI |
| RF-API-10 | Expor `GET /health` sem auth, sem rate limit (healthcheck Docker) |

## Requisitos não funcionais

- TypeScript strict; 20 testes de referência; `bun run typecheck` limpo.
- Geração stateless; nenhum dado gerado persistido.
- Telemetria NDJSON no stdout, desligável.
- Preflight CORS respondido antes do auth (DEC-007).

## Base e autenticação

- **Base URL:** `http://localhost:3000/v1`
- **Header obrigatório:** `x-api-key`. Seed (DEC-027): com `SEED_API_KEY` a chave é inserida (`.env.example` usa `dev-key-123` em dev); sem ela e com banco vazio, uma chave `tk_…` é gerada e logada uma única vez.
- **Content-Type:** `application/json` nos POSTs
- **Docs:** `GET /docs` (Swagger UI) e `GET /openapi.json` (fora de `/v1`, sem auth)
- **Health:** `GET /health` → `200 { "status": "ok", "uptime": <segundos> }`, sem auth e sem rate limit

**CORS** (DEC-028): `CORS_ORIGINS` vazio libera todas as origens; preenchido só permite as listadas (`403 CORS_FORBIDDEN` nas demais). Requisições sem `Origin` passam. Headers expostos: `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`, `Retry-After`.

Erros de auth:

```json
{ "error": { "code": "MISSING_API_KEY", "message": "Header x-api-key ausente." } }
{ "error": { "code": "INVALID_API_KEY", "message": "Chave de API inválida." } }
```

## Contratos

### GET /cpf

Resposta `200`:

```json
{
  "cpf": "52998224725",
  "cpfFormatado": "529.982.247-25",
  "estadoOrigem": "SP",
  "regiaoFiscal": 8
}
```

- `regiaoFiscal`: 0–9 (9º dígito). `estadoOrigem`: UF sorteada dentro da região.
- Nunca gera sequências de dígitos iguais.

### GET /cnpj

Query (opcional): `format=alpha|legacy` (padrão `alpha`), `filial=true|false` (padrão `false`).
`filial` também aceita `1`/`0`. Valor inválido → `400 VALIDATION_ERROR` com `details.valid`.

Resposta `200`:

```json
{
  "cnpj": "12ABC34501DE35",
  "cnpjFormatado": "12.ABC.345/01DE-35",
  "formato": "alpha",
  "tipo": "matriz",
  "raiz": "12ABC345",
  "ordem": "0001",
  "digitoVerificador": "35"
}
```

- `tipo`: `matriz` quando `ordem === "0001"`, senão `filial`.
- No formato `legacy`, as 12 primeiras posições são numéricas.

### GET /pessoas

Resposta `200` com uma pessoa coerente:

```json
{
  "nome": "Mariana Costa Ferreira",
  "cpf": "52998224725",
  "cpfFormatado": "529.982.247-25",
  "estadoOrigemCPF": "SP",
  "rg": "12.345.678-9",
  "dataNascimento": "1990-04-18",
  "endereco": {
    "logradouro": "Rua das Flores",
    "numero": "123",
    "complemento": "Apto 45",
    "bairro": "Centro",
    "cidade": "São Paulo",
    "uf": "SP",
    "cep": "01001000",
    "cepFormatado": "01001-000"
  },
  "contatos": {
    "email": "mariana.costa.ferreira@exemplo.test",
    "telefone": "+5511912345678"
  }
}
```

- `complemento` pode ser `null`.
- `dataNascimento`: `AAAA-MM-DD` (idade 18–80).
- `endereco.cep`: 8 dígitos sem máscara; `cepFormatado`: `00000-000`.
- `contatos.telefone`: E.164 `+55DDD9XXXXXXXX`.
- `contatos.email`: sempre `@exemplo.test`.
- Cidade, UF, CEP, DDD e bairro são consistentes entre si.

### GET /cartao-credito

Query (opcional): `bandeira=visa|mastercard|amex|elo|hipercard` (sorteada se omitida).
Valor inválido → `400 VALIDATION_ERROR` com `details.valid`.

Resposta `200` (valores ilustrativos):

```json
{
  "numero": "4111111111111111",
  "numeroFormatado": "4111 1111 1111 1111",
  "bandeira": "visa",
  "cvv": "123",
  "validade": "03/2029",
  "titular": "MARIANA COSTA"
}
```

- `numero` passa no Luhn; BINs vêm de `data/bins.json`.
- `titular`: nome sem acentos, em maiúsculas.
- `validade`: `MM/AAAA`, 1–5 anos à frente.

### POST /cpf/validar

Body: `{ "cpf": "529.982.247-25" }` (string obrigatória; máscara é ignorada no cálculo).

Resposta `200` (válido):

```json
{ "valid": true, "cpf": "52998224725", "cpfOriginal": "529.982.247-25", "reason": null }
```

Resposta `200` (inválido):

```json
{ "valid": false, "cpf": "11111111111", "cpfOriginal": "111.111.111-11", "reason": "ALL_SAME_DIGITS" }
```

`reason`: `INVALID_LENGTH` | `ALL_SAME_DIGITS` | `INVALID_CHECK_DIGIT` | `null`.

### POST /cnpj/validar

Body: `{ "cnpj": "12.ABC.345/01DE-35" }`.

```json
{
  "valid": true,
  "cnpj": "12ABC34501DE35",
  "cnpjOriginal": "12.ABC.345/01DE-35",
  "formato": "alpha",
  "reason": null
}
```

- `cnpj` normalizado (maiúsculo, sem pontuação); `formato`: `alpha` | `legacy` | `null` (caracteres inválidos).
- `reason`: `INVALID_LENGTH` | `INVALID_CHARACTERS` | `ALL_SAME_DIGITS` | `INVALID_CHECK_DIGIT` | `null`.

## Erros

| HTTP | code | Quando |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Query/body inválidos; JSON malformado ("Corpo JSON inválido.") |
| 401 | `MISSING_API_KEY` | Sem header `x-api-key` |
| 401 | `INVALID_API_KEY` | Chave não cadastrada |
| 403 | `CORS_FORBIDDEN` | `Origin` não está em `CORS_ORIGINS` |
| 404 | `NOT_FOUND` | Rota inexistente |
| 429 | `RATE_LIMITED` | Bucket esgotado (`details.retryAfter`) |
| 500 | `INTERNAL_ERROR` | Falha inesperada |

## Rate limit

- Token bucket em memória, por chave. `RateLimit-Limit` = `RATE_LIMIT_PER_S` (10); burst = `RATE_LIMIT_BURST` (30) — ver DEC-026.
- Headers em toda resposta autenticada: `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`.
- `429`: inclui `Retry-After` (segundos) e `details.retryAfter`.

## Idempotência

- Header opcional `Idempotency-Key` em `POST /cpf/validar` e `/cnpj/validar`.
- Chave de cache: `apiKey | method | rota | Idempotency-Key`; TTL 24h; em memória.
- Apenas respostas `200` são cacheadas; mesma chave devolve a mesma resposta.

## Telemetria

Eventos NDJSON (`ts` inclusa) no stdout:

| Evento | Campos |
|---|---|
| `request.completed` | `requestId`, `apiKey` (ou null), `method`, `path`, `status`, `latencyMs`, `rateLimited` |
| `auth.failed` | `reason` (`missing`/`invalid`), `path`, `keyLength` (só invalid) |
| `rate_limit.exceeded` | `apiKey`, `path`, `retryAfter` |
| `api_key.seeded` | `source: "env"` (emitido quando a chave de `SEED_API_KEY` é nova) |
| `api_key.generated` | `apiKey`, `message` (chave `tk_…` gerada em banco vazio; exibida uma vez) |

Nunca loga o valor da chave nem dados gerados. `TELEMETRY_DISABLED=1` desliga.

## Critérios de aceite

- [x] `bun test` passa (25 testes).
- [x] `bun run typecheck` sem erros.
- [x] `curl -H "x-api-key: dev-key-123" .../v1/cpf` → 200; sem chave → 401; chave errada → 401.
- [x] `OPTIONS /v1/cpf` → 204 com headers CORS.
- [x] Swagger em `/docs` e spec em `/openapi.json`.
- [x] `POST /validar` com `Idempotency-Key` repetido devolve a mesma resposta.
- [x] `GET /health` → 200 sem chave.
- [x] `CORS_ORIGINS` lista origem permitida, rejeita não listada (403) e libera sem `Origin`.
- [x] Sem `SEED_API_KEY` e banco vazio, gera uma chave `tk_…` utilizável.

## Fora de escopo / backlog

- Endpoints de gestão/revogação de chaves (BL-11).
- Persistir idempotência e rate limit entre restarts.
- Métricas/observabilidade além de NDJSON.
- Quotas, planos ou billing (proibido por DEC-003).
