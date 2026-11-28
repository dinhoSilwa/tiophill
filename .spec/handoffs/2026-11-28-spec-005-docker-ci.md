# HO-002 — Handoff de 2026-11-28 (SPEC-005)

- **Autor:** sessão Claude Code
- **Estado:** SPEC-005 implementada e validada (Docker, CI/GHCR, `/health`, seed `tk_`, CORS allowlist).
- **Como retomar:** ler `../README.md` → este handoff → [../specs/ci-docker.md](../specs/ci-docker.md).

## O que foi feito nesta sessão

1. **Docker:** `Dockerfile` multi-stage (`oven/bun:1.3-slim`), `.dockerignore`, `docker-compose.yml` endurecido (read-only, tmpfs `/tmp`, `no-new-privileges`, `cap_drop ALL`, volume `./data-db`, memória 512M, healthcheck).
2. **Seed (DEC-027):** `seedDevKey` → `seedApiKey`; sem default `dev-key-123`; `SEED_API_KEY` insere + evento `api_key.seeded`; banco vazio sem env gera `tk_…` + evento `api_key.generated`. Sem créditos.
3. **`GET /health`** em `src/index.ts` (antes do auth, sem rate limit).
4. **CORS (DEC-028):** `createCors` com `CORS_ORIGINS`, lista vazia libera tudo, origem não listada → `403 CORS_FORBIDDEN`, sem `Origin` passa, headers expostos de rate limit.
5. **CI/CD:** `.github/workflows/ci.yml` (typecheck, test, build em push/PR) e `release.yml` (tag `v*` → GHCR, semver + `latest`, cache GHA, nome em minúsculas).
6. **README:** badges CI/GHCR, env `CORS_ORIGINS`, seção "Rodando com Docker", `/health`, novos eventos de telemetria.
7. **Site:** cards de autenticação atualizados (chave de dev vs. chave gerada).
8. **Testes:** 25 testes; novos casos de `/health`, seed `tk_` e CORS.
9. **`.spec`:** SPEC-005 com status/implementação/conflitos resolvidos; DEC-027/028/029; backlog BL-12/BL-16 concluídos e BL-17/BL-18 abertos.

## Validação executada

```bash
bun run typecheck   # ok
bun test            # 25 pass, 0 fail
bun run build       # dist/server.js (2.27 MB)
docker compose config -q                         # ok
docker build -t tiophill:local .                 # ok
```

- Container executado com `--read-only --tmpfs /tmp --security-opt no-new-privileges --cap-drop ALL` e volume nomeado em `/app/data-db`: `/health` 200, chave `tk_` gerada, usada em `/v1/cpf` e **preservada após restart** (1 linha); healthcheck `healthy`.
- Smoke test em processo: `/health` 200 sem chave, CORS permite origem listada, expõe headers de rate limit, rejeita não listada com `403 CORS_FORBIDDEN` e libera requisição sem `Origin`.
- CI verde no push (`46195594224`) e release `v1.0.0` verde (`46196230020`), publicando `1.0.0`, `1.0` e `latest` no GHCR. Pacote público confirmado por consulta anônima à API (`tags/list` 200).

## Estado atual

| Área | Estado |
|---|---|
| API v1 | Estável; 25 testes; typecheck/build ok |
| Seed | `SEED_API_KEY` ou `tk_…` gerada em banco vazio |
| Docker | Build/execução validados; imagem pública em `ghcr.io/dinhosilwa/tiophill` |
| CI/CD | CI verde; release `v1.0.0` publicado no GHCR (tags `1.0.0`, `1.0`, `latest`) |
| Extensão | MVP funcional; sem validação manual (BL-03) |
| Site | Pronto; não hospedado |
| Dashboard | Proposto (SPEC-004), aguardando aprovação |

## Como rodar

```bash
# API
bun install && bun run dev        # http://localhost:3000 (docs em /docs)

# Docker
docker pull ghcr.io/dinhosilwa/tiophill:latest
docker compose up -d
docker logs tiophill | grep api_key.generated

# Extensão (sideload)
# chrome://extensions → Modo do desenvolvedor → Carregar sem compactação → extension/
# Opções: API key dev-key-123, URL http://localhost:3000/v1
```

## Pendências

- **BL-03:** validar a extensão manualmente no Chrome.
- **BL-10:** renomear `C:\Projetcs\tiofill` → `tiophill` (bloqueado enquanto a pasta estiver em uso).
- Leva commitada e enviada (`e82b163`, `f6018b7`, `e887467`); tag `v1.0.0` publicada.
- `dev-key-123` continua como chave de dev via `.env.example`; em produção usar `tk_…` ou `SEED_API_KEY` própria.

## Próximo passo recomendado

1. Retomar o dashboard da extensão (SPEC-004 / BL-01).
2. Validar a extensão manualmente no Chrome (BL-03).
