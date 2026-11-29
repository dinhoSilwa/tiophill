# tiophill — Segundo cérebro (SDD)

> Compilado vivo de contexto, decisões e especificações do projeto **tiophill**.
> Objetivo: nenhuma sessão perde contexto. Leia antes de codar; atualize depois de decidir.

**Última atualização:** 2026-11-28
**Estado atual:** API v1, extensão, demo, site e entrega Docker/CI (SPEC-005) implementados e validados; imagem `v1.0.1` pública e rodando no GHCR/Dokploy. Telemetria não loga mais a API key (DEC-031), porta 3000 só no loopback e `pull_policy: always` (DEC-032); chave vazada rotacionada. Site no GitHub Pages (`/site/`). **Painel de histórico da extensão implementado (v0.2.0, SPEC-004/DEC-033)** — validação manual no Chrome pendente (BL-03). **Portabilidade Node + Bun implementada (SPEC-006/DEC-034, BL-19): driver SQLite plugável, vitest, lane Node via `tsx`; CI matrix Bun+Node.** **Site: demo interativo, fim do overflow mobile e distribuição da extensão via Release `v1.0.2` — download `.zip` + link da página de releases (DEC-035).**

---

## Fluxo SDD (Spec → Drive → Develop)

1. **Spec** — registrar o que será feito, contratos e critérios de aceite antes de codar.
2. **Drive** — conduzir a implementação em passos pequenos e verificáveis (build, testes, screenshots).
3. **Develop** — implementar, validar e revisar; corrigir divergências entre spec e código.
4. **Handoff** — ao encerrar uma sessão, registrar estado, decisões e próximos passos.

Regra de ouro: **decisão não registrada não existe**. Se mudou de ideia, atualize o documento — não deixe a decisão só no chat.

## Mapa de arquivos

```
.spec/
├─ README.md                     ← você está aqui
├─ context/
│  ├─ overview.md                escopo, princípios, estado
│  ├─ stack.md                   stack, comandos, arquitetura, config
│  ├─ decisions.md               log de decisões (DEC-###)
│  └─ glossary.md                termos do domínio
├─ specs/
│  ├─ api.md                     API v1 (implementado)
│  ├─ extension.md               extensão Chrome (implementado)
│  ├─ site.md                    design system + landing (implementado)
│  ├─ ci-docker.md               Docker + CI/GHCR (implementado)
│  ├─ extension-dashboard.md     histórico/gestão (implementado)
│  └─ runtime-portability.md     Node + Bun / qualquer PM (implementado)
├─ backlog/
│  └─ backlog.md                 próximos itens (BL-##)
└─ handoffs/
   ├─ 2026-11-28-contexto-inicial.md      estado inicial (HO-001)
   ├─ 2026-11-28-spec-005-docker-ci.md    entrega Docker/CI (HO-002)
   ├─ 2026-11-28-deploy-dokploy.md        deploy Dokploy + named volume (HO-003)
   ├─ 2026-11-28-security-deploy.md       segurança + deploy v1.0.1 (HO-004)
   ├─ 2026-11-28-extension-dashboard.md   painel de histórico da extensão (HO-005)
   ├─ 2026-11-28-runtime-portability.md   portabilidade Node + Bun (HO-006)
   └─ 2026-11-28-site-demo-release.md      site: demo, mobile e download da extensão (HO-007)
```

## Convenções

- **IDs:** `DEC-###` (decisão), `SPEC-###` (spec), `BL-##` (backlog), `HO-###` (handoff).
- **Status:** `proposto`, `aceito`, `implementado`, `descartado` (specs também usam `rascunho`).
- **Datas:** sempre absolutas, ISO `AAAA-MM-DD`.
- **Uma decisão por entrada.** Inclua contexto, decisão e consequências.
- **Spec implementada** deve citar arquivos reais e critérios de aceite verificáveis.

## Como retomar uma sessão (Claude Code)

1. Leia este `README.md`.
2. Leia o handoff mais recente em `handoffs/`.
3. Leia o spec da área em que vai mexer (`specs/`).
4. Antes de encerrar: registre decisões novas e escreva um handoff.

## Atalhos

- Estado atual do projeto → [handoff mais recente](handoffs/2026-11-28-site-demo-release.md)
- Decisões → [decisions.md](context/decisions.md)
- Pendências → [backlog.md](backlog/backlog.md)
- API → [specs/api.md](specs/api.md)
- Extensão → [specs/extension.md](specs/extension.md)
- Site → [specs/site.md](specs/site.md)
- Docker/CI → [specs/ci-docker.md](specs/ci-docker.md)
- Dashboard da extensão → [specs/extension-dashboard.md](specs/extension-dashboard.md)
- Portabilidade de runtime (Node + Bun) → [specs/runtime-portability.md](specs/runtime-portability.md)
- Visão geral → [context/overview.md](context/overview.md)
