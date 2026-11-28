# HO-001 — Handoff de 2026-11-28

- **Autor:** sessão Claude Code
- **Estado:** API v1, extensão MVP, demo e site entregues; `.spec` criado. Dashboard da extensão proposto.
- **Como retomar:** ler `../README.md` → este handoff → o spec da área.

## O que foi feito nesta sessão

1. **Design system pixel-retrô** em `site/styles` (tokens, base, componentes) — sem sidebar.
2. **Landing page** em `site/index.html` (hero, features, endpoints sem créditos, playground, quickstart, auth, limites, extensão, uso responsável, CTA, footer).
3. Ajustes de **legibilidade**: títulos em Space Mono (Pixelify só decorativa), hero menor, eyebrow removido, respiro no destaque amarelo.
4. Retrato otimizado em `site/assets/tiophill-portrait.png` (680px); original mantido na raiz.
5. Validação com **Chrome headless** (desktop 1440px, mobile 500px), HTML/CSS/JS balanceados, assets 200.
6. Commit e push do site: `6e9bc4e`.
7. Criação deste `.spec` (segundo cérebro / SDD) — **ainda não commitado**.

## Estado atual

| Área | Estado |
|---|---|
| API v1 | Estável; 20 testes; typecheck ok |
| Extensão | MVP funcional; **sem validação manual em navegador** (BL-03) |
| Demo | `demo/cadastro.html` pronta |
| Site | Pronto; não hospedado |
| `.spec` | Criado agora; revisar e commitar |
| Dashboard da extensão | Proposta (SPEC-004) aguardando aprovação |

## Como rodar

```bash
# API
bun install
bun run seed
bun run dev            # http://localhost:3000  (docs em /docs)

# Extensão (sideload)
# chrome://extensions → Modo do desenvolvedor → Carregar sem compactação → pasta extension/
# Opções: API key dev-key-123, URL http://localhost:3000/v1

# Demo
# abra demo/cadastro.html (via servidor estático ou file://)

# Site (prévia estática)
# ex.: bunx serve . -l 5500  → http://localhost:5500/site/index.html
```

## Commits recentes

```
6e9bc4e feat(site): design system pixel-retrô e landing page de apresentação
6cced27 feat(demo): página de cadastro para testar a extensão
0d15f95 docs: adiciona README do projeto
4c06034 chore(extension): ícone (tiophilllogo) e template .env.example
7bffff2 fix: trata preflight CORS/OPTIONS antes do auth e loga falhas de autenticação
25f8a68 feat(extension): extensão Chrome para preencher formulários com dados sintéticos
b0871b9 feat: API de dados sintéticos brasileiros (tiophill)
```

Branch `main`, remote `https://github.com/dinhoSilwa/tiophill.git`. Árvore limpa antes desta edição do `.spec`.

## Decisões tomadas agora

- DEC-020 design system pixel-retrô sem sidebar;
- DEC-021 tipografia legível (Space Mono + Pixelify decorativa);
- DEC-022 site estático com playground direto na API;
- DEC-023 git/main/commits convencionais;
- DEC-024 proposta do dashboard/histórico da extensão;
- DEC-025 adoção do `.spec`/SDD.

## Pendências e riscos

- **BL-03:** validar a extensão no Chrome (nunca testada em navegador nesta sessão).
- **BL-10:** renomear `C:\Projetcs\tiofill` → `tiophill` (bloqueado enquanto a pasta estiver em uso).
- `.spec` precisa ser **commitado** junto com a próxima leva.
- Playground do site depende de API local + CORS; sem API mostra erro de rede.
- `dev-key-123` é padrão de desenvolvimento — trocar em qualquer ambiente real.
- Botões/links do site apontam para `http://localhost:3000/docs`; em produção precisarão de URL pública.

## Próximo passo recomendado

1. Aprovar a SPEC-004 e implementar o **MVP1 do dashboard** (BL-01): gravação no popup + `dashboard.html`.
2. Estender `TIOPHILL_SCAN` com `label` para o detalhe do histórico.
3. Antes de codar: decidir as questões abertas da SPEC-004 (guardar valores por padrão? erro no histórico? export?).
4. Ao terminar: atualizar decisões/backlog e escrever novo handoff.
