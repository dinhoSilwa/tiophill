# HO-007 — Handoff de 2026-11-28 (site: demo interativo, mobile e download da extensão)

- **Autor:** sessão Claude Code
- **Estado:** SPEC-003 atualizada. A landing tem demo interativo (passo 1–3), menu horizontal sem quebra, overflow mobile corrigido e seção Extensão com **download direto do `.zip`** + **link para a página de releases** (Release `v1.0.2`). DEC-035 registrada.
- **Como retomar:** ler `../README.md` → este handoff → [../specs/site.md](../specs/site.md) e DEC-035.

## O que foi feito

1. **Demo interativo `#como-funciona` (SPEC-003):** três etapas (formulário vazio → clique em preencher → preenchido), preenchimento campo a campo (typewriter 20 ms/char) com persona sintética fixa, estados `is-active`/`is-done`/`is-filled`, status `6/6`, botão Limpar/Preencher de novo; respeita `prefers-reduced-motion`; sem chamada à API.
2. **Navegação:** `white-space: nowrap`, `flex-wrap: nowrap`, padding reduzido e breakpoints (1080/960px); item "Como funciona" removido do menu (a seção permanece na página); link externo GitHub com destaque.
3. **Overflow horizontal no mobile:** grids trocados para `minmax(0, 1fr)` (step, cards, playground, form do mock), `min-width: 0` e ellipsis na URL do mock; verificado em 390/360/320px com `scrollWidth == clientWidth`.
4. **Distribuição da extensão:** job `extension` no `release.yml` (empacota `extension/` em `tiophill-extension.zip` + `softprops/action-gh-release`), botão de download e link "Ver release no GitHub ↗" na seção Extensão, README atualizado; tag `v1.0.2` publicada com o asset (DEC-035).

## Verificação (local/remota)

- Demo validado por screenshot headless/CDP: estado vazio e preenchido (`✓ 6/6 campos preenchidos`).
- Seção Extensão capturada via CDP em 1440px e 390px: dois CTAs empilhados de forma limpa, sem overflow.
- `curl -I` nas duas URLs: zip → 200 (redirect para o asset) e `releases/latest` → 200 (tag `v1.0.2`).
- Commits enviados para `origin/main`: `3d6c28d` (demo + menu), `80cf9aa` (overflow mobile), `932579f` (download via Release), `57ee419` (link da página de releases).

## Pendências / próximos passos

- Seguem abertos: **BL-03** (QA manual da extensão/dashboard no Chrome), **BL-10** (renomear diretório local), BL-04/BL-05 (cartão/CNPJ), BL-07 (popup pixel-retrô), BL-13 (service worker).
- Opcional: o quickstart do site ainda cita apenas "Bun 1.3+"; com a SPEC-006 (Node + Bun), vale mencionar npm/Node.
