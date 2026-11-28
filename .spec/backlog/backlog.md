# Backlog

- **Atualizado:** 2026-11-28
- Prioridade: **P0** (bloqueia/urgente), **P1** (próximo), **P2** (depois), **P3** (ideia).
- Status: `todo`, `doing`, `done`, `blocked`.

## Próximos

| ID | Item | Prioridade | Status | Notas |
|---|---|---|---|---|
| BL-01 | Dashboard/histórico da extensão (MVP1) | P1 | todo | SPEC-004; captura no popup + `dashboard.html` (KPIs, lista, limpar) |
| BL-02 | Dashboard MVP2: busca/filtros, export JSON/CSV, toggle de valores, retenção | P1 | todo | depende de BL-01 |
| BL-03 | Validar a extensão manualmente no Chrome (sideload + demo) | P0 | todo | QA pendente desde o MVP; registrar resultado no handoff |
| BL-04 | Preencher campos de cartão (`cardNumber/Expiry/Cvv/Name`) via `/cartao-credito` | P2 | todo | hoje são classificados e ignorados |
| BL-05 | Preencher CNPJ (campos `cnpj`) com `/cnpj` | P2 | todo | hoje classificados sem fonte |
| BL-06 | Testes automatizados da classificação/content script | P2 | todo | evitar regressão nas regex de campos |
| BL-07 | UI da extensão (popup/opções) no design pixel-retrô | P3 | todo | hoje é UI neutra |
| BL-08 | Atalho de teclado para abrir o painel | P3 | todo | `chrome.commands` |
| BL-09 | Publicar o site (GitHub Pages ou similar) | P2 | todo | site é estático; playground depende de API local |
| BL-10 | Renomear diretório local `C:\Projetcs\tiofill` → `tiophill` | P1 | blocked | bloqueado enquanto a sessão trava a pasta; script pronto |
| BL-11 | Gestão de API keys (criar/revogar via API) | P3 | todo | hoje só semeadura/INSERT manual + restart |
| BL-12 | CI (GitHub Actions: `bun test` + `typecheck`) | P2 | todo | proteção contra regressões |
| BL-13 | Captura em background (service worker) para histórico confiável | P3 | todo | só se o popup se mostrar insuficiente |
| BL-14 | Gráfico de preenchimentos por dia no painel | P3 | todo | fase MVP3 |
| BL-15 | Documentar schemas no OpenAPI além do básico | P3 | todo | melhorar exemplos e respostas de erro |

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
