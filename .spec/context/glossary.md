# Contexto — Glossário

- **Status:** ativo
- **Atualizado:** 2026-11-28

## Domínio brasileiro

- **CPF** — Cadastro de Pessoa Física. 11 dígitos; os 2 últimos são dígitos verificadores (DV). O 9º dígito indica a **região fiscal** (0–9), que mapeia para estados de origem.
- **CNPJ** — Cadastro Nacional da Pessoa Jurídica. 14 posições; os 2 últimos são DV. **Legado**: numérico. **Alfanumérico**: primeiras 12 posições podem conter letras (valores 10–35, `A=10 … Z=35` no cálculo do DV).
- **Matriz / filial** — matriz usa ordem `0001`; filial usa outra ordem (0002+).
- **Raiz** — 8 primeiros caracteres do CNPJ. **Ordem** — 4 dígitos seguintes. **DV** — 2 últimos.
- **Região fiscal** — agrupamento de estados associado ao 9º dígito do CPF.
- **RG** — documento de identidade estadual (gerado aqui apenas como número sintético formatado).
- **CEP** — código postal de 8 dígitos. **UF** — unidade federativa (2 letras). **DDD** — código de área telefônica.
- **Luhn** — algoritmo de dígito verificador usado em cartões de crédito.
- **BIN** — Bank Identification Number: prefixo do cartão que identifica a bandeira.
- **Bandeira** — visa, mastercard, amex, elo, hipercard.

## Produto

- **Pessoa sintética** — registro completo gerado: nome, CPF, RG, nascimento, endereço e contatos **coerentes entre si** (mesma cidade/UF/CEP/DDD).
- **Dados 100% sintéticos** — gerados por algoritmo; não correspondem a pessoas, empresas ou cartões reais.
- **Formulário de demonstração** — `demo/cadastro.html`, com os mesmos campos que a extensão reconhece.

## API / infraestrutura

- **Envelope de erro** — corpo padrão `{ "error": { code, message, details? } }`.
- **Token bucket** — algoritmo de rate limit: um balde de tokens reabastecido a uma taxa por segundo, com burst máximo.
- **Idempotência** — repetir a mesma requisição (mesma `Idempotency-Key`) devolve a resposta já calculada, sem reprocessar.
- **NDJSON** — JSON por linha no stdout; formato dos eventos de telemetria.
- **Preflight** — requisição `OPTIONS` que o browser faz antes de chamadas CORS com headers customizados (como `x-api-key`).
- **12-factor** — aplicação configurável por variáveis de ambiente.

## Extensão

- **MV3** — Manifest V3, modelo atual de extensões do Chrome.
- **activeTab / scripting** — permissões que permitem injetar código na aba ativa sob demanda (sem content script permanente).
- **Content script** — código injetado na página para ler/preencher o DOM.
- **Native setter** — definir `value` pelo setter do protótipo do elemento, necessário para que frameworks (React/Vue) percebam a mudança; combinado com eventos `input`/`change`/`blur`.
- **kind** — classificação interna de um campo (`cpf`, `email`, `cep`, `fullName`, …).
- **ref** — identificador temporário (`data-tiophill-ref`) que liga o campo classificado ao elemento no DOM.

## Processo

- **SDD** — Spec-Driven Development: Spec → Drive → Develop (+ handoff).
- **Spec** — documento de contrato/critérios de aceite de uma área ou feature.
- **Decisão (DEC)** — registro de uma escolha com contexto e consequências.
- **Handoff (HO)** — snapshot de estado ao fim de uma sessão para a próxima retomar.
- **Backlog (BL)** — itens priorizados ainda não implementados.
