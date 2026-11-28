# Contexto — Visão geral

- **Status:** ativo
- **Atualizado:** 2026-11-28

## O que é

**tiophill** é uma API de geração e validação de **dados sintéticos brasileiros** (CPF, CNPJ, pessoas e cartões), uma **extensão do Chrome** que preenche formulários com esses dados e um **site de apresentação**.

## Problema

Testar formulários e fluxos brasileiros exige CPF/CNPJ válidos, pessoas coerentes e cartões que passem no Luhn. Criar isso manualmente é lento, repetitivo e — quando se usa documento real — um risco de privacidade. tiophill gera massa de teste válida e descartável em uma chamada.

## Público

Desenvolvedores, QA e times de produto que precisam de dados de teste brasileiros rodando **localmente**, sem depender de serviços externos.

## Escopo atual (implementado)

- **API v1** (Bun + Express): `/cpf`, `/cnpj`, `/pessoas`, `/cartao-credito`, `POST /cpf/validar`, `POST /cnpj/validar`.
- Auth por `x-api-key`, rate limit por chave, idempotência, telemetria NDJSON, OpenAPI/Swagger.
- **Extensão Chrome MV3**: identifica campos do formulário e preenche com uma pessoa sintética coerente.
- **Demo** de cadastro (`demo/cadastro.html`) para testar a extensão.
- **Site** de apresentação (landing) com design system próprio pixel-retrô.
- **Entrega**: Dockerfile multi-stage, compose endurecido, `GET /health`, CI (typecheck/test/build) e release no GHCR por tag.
- README e este `.spec`.

## Fora de escopo (explícito)

- Dados reais, personas reais ou cartões reais.
- Fraude, burlar verificação de identidade ou qualquer uso enganoso.
- **Monetização**: planos, créditos, cobrança. Removido por decisão (DEC-003).
- Contas de usuário, multiusuário, painel web hospedado, multi-tenant.
- Persistir no backend os dados gerados (a API é stateless nesse sentido).
- Processar pagamentos ou cartões de verdade.

## Princípios

1. **Synthetic-only** — dados derivados de algoritmos de DV e Luhn; não correspondem a pessoas/empresas.
2. **Local-first** — roda na máquina do desenvolvedor; sem nuvem obrigatória.
3. **Gratuito e sem planos/créditos** (DEC-003).
4. **12-factor** — configuração por variáveis de ambiente.
5. **Persistência mínima** — o SQLite guarda apenas API keys.
6. **Segurança por padrão** — chave nunca hardcoded; preflight CORS tratado; telemetria sem PII.

## Estado e próximos passos

| Área | Estado |
|---|---|
| API v1 | Estável — 25 testes, typecheck/build ok |
| Extensão | MVP funcional; **não validada em navegador nesta sessão** |
| Demo | Pronta |
| Site | Pronto (não hospedado) |
| Docker/CI | Implementado; build e container validados localmente |
| Dashboard da extensão | **Proposta** aguardando aprovação |

- **Próximos passos:** publicar `v1.0.0` no GHCR (BL-18); depois histórico/gestão da extensão (`specs/extension-dashboard.md`).
- **Pendência operacional:** diretório local ainda é `C:\Projetcs\tiofill`; renomear para `tiophill` após fechar a sessão (a pasta fica travada pelo processo atual).

## Links

- Repositório: https://github.com/dinhoSilwa/tiophill
- README: [../../README.md](../../README.md)
- Decisões: [decisions.md](decisions.md) · Stack: [stack.md](stack.md) · Glossário: [glossary.md](glossary.md)
