# Backlog

- **Atualizado:** 2026-11-28 (pós-SPEC-006)
- Prioridade: **P0** (bloqueia/urgente), **P1** (próximo), **P2** (depois), **P3** (ideia).
- Status: `todo`, `doing`, `done`, `blocked`.

## Próximos

| ID | Item | Prioridade | Status | Notas |
|---|---|---|---|---|
| BL-01 | Dashboard/histórico da extensão (MVP1) | P1 | done | SPEC-004; captura no popup + `dashboard.html` (KPIs, lista, limpar) |
| BL-02 | Dashboard MVP2: busca/filtros, export JSON/CSV, toggle de valores, retenção | P1 | done | busca, filtro por site, export JSON, toggle e retenção implementados |
| BL-03 | Validar a extensão manualmente no Chrome (sideload + demo) | P0 | todo | QA pendente desde o MVP; registrar resultado no handoff |
| BL-04 | Preencher campos de cartão (`cardNumber/Expiry/Cvv/Name`) via `/cartao-credito` | P2 | todo | hoje são classificados e ignorados |
| BL-05 | Preencher CNPJ (campos `cnpj`) com `/cnpj` | P2 | todo | hoje classificados sem fonte |
| BL-06 | Testes automatizados da classificação/content script | P2 | todo | evitar regressão nas regex de campos |
| BL-07 | UI da extensão (popup/opções) no design pixel-retrô | P3 | todo | hoje é UI neutra |
| BL-08 | Atalho de teclado para abrir o painel | P3 | todo | `chrome.commands` |
| BL-09 | Publicar o site (GitHub Pages ou similar) | P2 | done | Pages legacy `main /`; landing em https://dinhosilwa.github.io/tiophill/site/ |
| BL-10 | Renomear diretório local `C:\Projetcs\tiofill` → `tiophill` | P1 | blocked | bloqueado enquanto a sessão trava a pasta; script pronto |
| BL-11 | Gestão de API keys (criar/revogar via API) | P3 | todo | hoje só semeadura/INSERT manual + restart |
| BL-12 | CI/CD + empacotamento Docker (SPEC-005) | P1 | done | Dockerfile, `.dockerignore`, compose, `/health`, `CORS_ORIGINS`, workflows ci/release, badges, README Docker |
| BL-13 | Captura em background (service worker) para histórico confiável | P3 | todo | só se o popup se mostrar insuficiente |
| BL-14 | Gráfico de preenchimentos por dia no painel | P3 | done | gráfico de 14 dias em CSS puro |
| BL-15 | Documentar schemas no OpenAPI além do básico | P3 | todo | melhorar exemplos e respostas de erro |
| BL-16 | Resolver conflitos da SPEC-005 antes de implementar | P0 | done | créditos removidos; seed `tk_` (DEC-027); CORS 403 definido (DEC-028) |
| BL-17 | Validar build/execução Docker quando o engine estiver online | P1 | done | build ok; container read-only/volume, `/health` 200, healthcheck healthy |
| BL-18 | Criar tag `v1.0.0`, tornar o pacote GHCR público e validar o release | P1 | done | release `46196230020`; tags `1.0.0`, `1.0`, `latest`; pull anônimo ok |
| BL-19 | Desacoplar runtime: rodar em Node + Bun (qualquer gerenciador) | P1 | done | SPEC-006, DEC-034; driver SQLite plugável (`node:sqlite`), `vitest`, `tsx` no lane Node, CI matrix Bun+Node |

## Concluído

| ID | Item | Data |
|---|---|---|
| — | API v1 (CPF, CNPJ alfa/legado, pessoas, cartões, validadores) | 2026-11 |
| — | Auth por API key + seed + cache em memória | 2026-11 |
| — | Rate limit, idempotência, telemetria, OpenAPI | 2026-11 |
| — | Correção de CORS/preflight antes do auth | 2026-11 |
| — | Extensão MV3 (popup, content, opções, ícones) | 2026-11 |
| — | README PT-BR | 2026-11 |
| — | Demo de cadastro | 2026-11 |
| — | Design system pixel-retrô + landing page | 2026-11-28 |
| — | `.spec` (contexto, decisões, specs, backlog, handoffs) | 2026-11-28 |
| — | Rate limit default 10 req/s + burst 30 (DEC-026) | 2026-11-28 |
| — | SPEC-005: Docker, CI/GHCR, `/health`, seed `tk_`, CORS allowlist | 2026-11-28 |
| — | Deploy no Dokploy estabilizado com named volume `tiophill-data` (DEC-030) | 2026-11-28 |
| — | Segurança: telemetria sem chave (DEC-031), v1.0.1, porta 3000 no loopback, `pull_policy` e rotação manual (DEC-032) | 2026-11-28 |
| — | Painel de histórico da extensão 0.2.0 (SPEC-004, DEC-033): gravação no popup, KPIs, gráfico 14 dias, busca/filtro, export/limpar | 2026-11-28 |
| — | Portabilidade de runtime Node + Bun (SPEC-006, DEC-034): driver SQLite plugável, vitest, lane Node via `tsx`, CI matrix | 2026-11-28 |
| — | Demo interativo da landing (passo 1–3), menu sem quebra e fim do overflow horizontal no mobile (SPEC-003) | 2026-11-28 |
| — | Distribuição da extensão via GitHub Release `v1.0.2` (DEC-035): download `.zip` + link da página de releases no site/README | 2026-11-28 |
