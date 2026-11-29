# HO-005 — Handoff de 2026-11-28 (painel de histórico da extensão 0.2.0)

- **Autor:** sessão Claude Code
- **Estado:** painel de histórico implementado (SPEC-004, DEC-033); extensão em `0.2.0`. Código testado no núcleo (39 testes verdes) e sintaxe validada; **validação manual no Chrome pendente (BL-03)**.
- **Como retomar:** ler `../README.md` → este handoff → [../specs/extension-dashboard.md](../specs/extension-dashboard.md) (SPEC-004) e DEC-024/DEC-033.

## O que foi feito

1. **`extension/history.js` (novo):** núcleo ESM com funções puras (`groupByDay`, `computeKpis`, `dailyCounts`, `filterEvents`/`matchesQuery`, formatação pt-BR, `kindLabel`, `truncate`) e storage em `chrome.storage.local` (`tiophill.history`, `tiophill.settings`). Escrita via `withHistory` (fila RMW por contexto; fallback de cota descartando metade).
2. **`extension/content.js`:** scan passa a devolver `label` curto (40 chars, `labelText` → placeholder/aria-label/name/id); fill devolve `{ filled, filledRefs }`. Retrocompatível com o popup anterior.
3. **`extension/popup.js` / `popup.html`:** `recordFill` grava o evento **antes** da mensagem de sucesso (best-effort, nunca quebra o fluxo); popup virou `type="module"`; link **Abrir painel** sempre visível (`chrome.tabs.create` de `dashboard.html`).
4. **`extension/dashboard.{html,css,js}` (novos):** painel em aba cheia — KPIs, gráfico de 14 dias em CSS puro, histórico por dia com `<details>` expansível, busca, filtro por site, exportar JSON (UTF-8), limpar com confirmação, toggle "Guardar valores" e retenção 50–2000. Renderização só com `textContent`/`createElement` (anti-XSS); atualização ao vivo via `chrome.storage.onChanged`. CSS adaptado de `site/styles` sem fontes remotas.
5. **`extension/options.html/js`:** link para o painel. **`manifest.json`:** versão `0.2.0` (sem permissões novas).
6. **`tests/history.test.js` (novo):** 12 testes das funções puras. Suíte total: **39 testes, 0 falhas**.

## Verificação

- `bun test` → 39 pass / 0 fail (inclui os 12 novos de histórico).
- Transpile-check dos 5 JS da extensão (Bun.Transpiler) → ok; `manifest.json` é JSON válido.
- **Pendente:** QA manual no Chrome (carregar sem compactação, preencher `demo/cadastro.html`, abrir painel, exportar, limpar, persistência após reiniciar, FIFO 500) — BL-03.

## Pendências

- **BL-03:** validar a extensão e o painel no Chrome (caminho principal e edge cases).
- **BL-08:** atalho de teclado para abrir o painel (`chrome.commands`).
- **BL-13:** captura em background (service worker) — só se o popup fechar antes do `storage.set` se mostrar um problema real.
- **BL-04/BL-05:** preencher cartão/CNPJ (hoje só classificados); o painel já exibirá esses kinds quando houver fonte.
- **BL-07:** aplicar o design pixel-retrô também ao popup/opções (o painel já usa).

## Próximo passo recomendado

1. Fazer o QA manual do painel no Chrome (BL-03) e registrar o resultado.
2. Se validado, seguir para BL-04/BL-05 (cartão/CNPJ) ou BL-07 (UI pixel-retrô do popup).
