# SPEC — Site de apresentação e design system

- **ID:** SPEC-003 · **Status:** implementado · **Atualizado:** 2026-11-28
- **Código:** `site/index.html`, `site/styles/tokens.css`, `site/styles/base.css`, `site/styles/components.css`, `site/assets/tiophill-portrait.png`

## Objetivo

Apresentar o projeto tiophill em uma **landing page** com identidade própria (pixel-retrô), documentação resumida, playground funcional e caminhos para API, extensão e demo — sem "cara de IA" e **sem sidebar**.

## Estrutura da página

| Seção (id) | Conteúdo |
|---|---|
| `#inicio` | Hero: título, subtítulo, CTAs, fatos e retrato emoldurado |
| aviso | Faixa "Dados 100% sintéticos" |
| `#visao` | 6 features (CPF, CNPJ, pessoas, cartões, validadores, extensão) |
| `#como-funciona` | Demo interativo: formulário vazio → clique em preencher → preenchido, campo a campo |
| `#endpoints` | 6 rotas + exemplo `curl` copiável (sem créditos) |
| `#playground` | Execução real de GET na API local |
| `#quickstart` | 3 passos (install, seed, dev) |
| `#autenticacao` | Chave de desenvolvimento vs. chave gerada (`tk_…`) |
| `#limites` | Token bucket, idempotência, telemetria |
| `#extensao` | Instalação (download direto `.zip` + link para a página de releases no GitHub, sideload), configuração, campos e link para a demo |
| `#seguranca` | Uso responsável |
| CTA final | "Pronto para testar?" + links Swagger/OpenAPI |
| Rodapé | Marca, GitHub, docs e demo |

A navegação é **horizontal e fixa** no topo (`site-header`). Não há sidebar (DEC-020). Itens do menu: Visão geral, Endpoints, Playground, Começar, Extensão, Autenticação (a seção “Como funciona” existe na página, mas não está no menu). O último item é um link externo **GitHub ↗** para o repositório (`target="_blank" rel="noopener"`), com borda/sombra dura para se destacar. O scrollspy só considera âncoras internas (`a[href^="#"]`), então o link externo não quebra a inicialização do script.

As seções são numeradas por `label` (`01 / …` a `09 / …`); "Como funciona" ocupa `02`, deslocando as seguintes.

## Demo interativo (`#como-funciona`)

Mostra o preenchimento de um formulário de exemplo em três etapas visuais (`demo__step`): **1) Formulário vazio**, **2) Clique em preencher**, **3) Preenchido**. Um mock de janela (`mock`) exibe campos reais somente-leitura (nome, CPF, e-mail, telefone, nascimento, cidade/UF) e roda a animação em JS inline (`#demoFill` → `runDemo`):

- Ao clicar em **Preencher**, cada campo é preenchido char a char com dados sintéticos fixos (persona de exemplo); o campo ativo ganha `is-filling` (amarelo) e, ao terminar, `is-filled` (verde + `✓` no label).
- Etapas ativas/feitas são sinalizadas com `is-active` (amarelo) e `is-done` (chip verde); o footer mostra o status (`aguardando` → `preenchendo…` → `✓ 6/6 campos preenchidos`).
- **Limpar** (`#demoReset`) zera os campos e volta à etapa 1. O botão muda para **↻ Preencher de novo** ao concluir.
- Respeita `prefers-reduced-motion` (preenche sem digitação). Sem requisição à API — é 100% local.

## Design system

Camadas carregadas em ordem:

1. `tokens.css` — variáveis (cor, tipografia, espaço, sombras, z-index).
2. `base.css` — reset, fundo quadriculado, tipografia base, utilitários, acessibilidade.
3. `components.css` — header, botões, hero, seções, endpoints, código, playground, passos, demo interativo (`demo`/`mock`), cards, footer, responsivo.

### Tokens principais

- **Cores:** `--ink #14131a`, `--paper #f3edde`, `--yellow #ffd23f`, `--blue #2f6bff`, `--blue-strong #1f4fd6`, `--green #3ad07f`, `--red #ff5a5a`, `--purple #9b6bff`.
- **Tipografia:** `--font-mono`/`--font-body` **Space Mono**; `--font-display` **Pixelify Sans** (apenas decorativo — DEC-021).
- **Escala:** `--fs-0` 12px → `--fs-7` clamp(52px, 10vw, 104px); corpo 15px.
- **Layout:** `--content-max 1120px`, `--header-h 64px`, `--measure 66ch`.
- **Estética:** `--radius 0`, `--shadow-hard 6px 6px 0`, `--shadow-hard-sm 4px 4px 0`; sem blur.
- **Movimento:** `.12s`, respeitando `prefers-reduced-motion`.

### Regras visuais

- Sombras **duras** (offset sólido), zero arredondamento.
- Fundo de grade de 24px em tom tênue.
- Botões com efeito de "apertar" (deslocam e perdem sombra no `:active`).
- Destaque amarelo com contorno preto; respiro acima da segunda linha do hero.

## Playground

Formulário com **Base URL** (padrão `http://localhost:3000/v1`), **API key** (padrão `dev-key-123`) e seletor de endpoint (`/cpf`, `/cnpj`, `/pessoas`, `/cartao-credito?bandeira=visa`). Ao executar:

- `fetch` direto do navegador com header `x-api-key`.
- Mostra JSON formatado e `status`; mensagem clara em erro de rede (API desligada/CORS).
- Depende da API local + CORS (DEC-007, DEC-022).

## Acessibilidade e responsivo

- Skip link, `:focus-visible` visível, landmarks (`header/nav/main/footer`), `aria-expanded` no menu.
- Scrollspy marca a seção ativa; botões de copiar código.
- Breakpoints: 960px (hero em coluna, features 2 col), 720px (menu hambúrguer, listas em coluna, etapas do demo em coluna), 520px (botões full-width, step compacto, formulário do demo em coluna única).
- Hero mobile com `clamp(24px, 8vw, 38px)` para não estourar em 320px.

## Assets

- `site/assets/tiophill-portrait.png` — derivado 680px do retrato (hero, logo do header e rodapé, favicon).
- Original: `tiophilllogo.png` na raiz (DEC-017).

## Critérios de aceite

- [x] CSS balanceado e HTML balanceado.
- [x] JS inline sem erro de sintaxe (nav, scrollspy, copiar, playground, demo interativo).
- [x] Demo interativo validado por screenshot (Chrome headless/CDP): estado vazio e preenchido (`6/6`), steps e checks corretos.
- [x] Todos os assets respondem 200 quando servidos estaticamente.
- [x] Seção Extensão com download direto do `.zip` e link para a página de releases (ambas as URLs respondem 200).
- [x] Desktop 1440px e mobile 500px validados por screenshot (Chrome headless).
- [x] Hero legível (Space Mono) e eyebrow removido.
- [x] Sem sidebar; nav horizontal fixa.
- [ ] Publicação/hospedagem do site (BL-09).

## Fora de escopo

- Backend próprio para o site; SSR; framework.
- Blog, i18n, dark mode.
- Cobrança/planos (proibido por DEC-003).
