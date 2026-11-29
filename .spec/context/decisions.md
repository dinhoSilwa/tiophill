# Contexto — Decisões (ADR log)

- **Status:** ativo · **Atualizado:** 2026-11-28
- Log **append-only**: não reescreva o passado. Para mudar algo, crie uma nova decisão e referencie a anterior (`Substitui DEC-XXX`).
- Datas de 2026-11-28 são **compilação retroativa** das sessões que construíram o projeto.

---

### DEC-001 · Nome do projeto: **tiophill**
- **Status:** aceito
- **Contexto:** o projeto começou como "tiofill".
- **Decisão:** padronizar tudo como **tiophill** (pacote, README, extensão, site, repo).
- **Consequências:** `package.json`, `bun.lock`, README, extensão e repo usam `tiophill`. O diretório local ainda é `C:\Projetcs\tiofill` — renomear quando a sessão não estiver travando a pasta.

### DEC-002 · Escopo do produto
- **Status:** aceito
- **Decisão:** três entregas no mesmo repositório — **API** de dados sintéticos, **extensão Chrome** de preenchimento e **site** de apresentação.
- **Consequências:** a extensão não gera dados; ela consome a API. O site é estático e reutiliza o design system.

### DEC-003 · Sem monetização
- **Status:** aceito
- **Contexto:** houve uma proposta de planos/créditos por rota.
- **Decisão:** **remover planos e créditos**. Projeto gratuito, sem cobrança e sem contagem de créditos na UI ou nos docs.
- **Consequências:** endpoints e site não exibem créditos; nada de billing no código.

### DEC-004 · Stack da API
- **Status:** aceito
- **Decisão:** **Bun 1.3+** (runtime, PM, testes, `bun:sqlite`) + **Express 4** + **TypeScript strict ESM**.
- **Consequências:** usar `bun test` e `tsc --noEmit`; evitar dependências que exijam Node-only.

### DEC-005 · Persistência mínima
- **Status:** aceito
- **Decisão:** SQLite (WAL) guarda **apenas a tabela `api_keys`**. Nenhum dado gerado é persistido.
- **Motivo:** geração é stateless; minimiza dados sensíveis e complexidade.
- **Consequências:** reiniciar a API não apaga dados (não há dados). Idempotência e rate limit são só em memória (ver DEC-009/010).

### DEC-006 · Autenticação por API key semeada
- **Status:** aceito
- **Decisão:** header `x-api-key` em todas as rotas `/v1`; chave de dev `dev-key-123` semeada no boot via `SEED_API_KEY`; `INSERT OR IGNORE`; cache de chaves em memória carregado no boot.
- **Consequências:** trocar chave no banco exige **restart**; chaves antigas continuam válidas; erro 401 com códigos `MISSING_API_KEY` / `INVALID_API_KEY`.

### DEC-007 · CORS antes do auth (correção de bug real)
- **Status:** aceito
- **Contexto:** o preflight `OPTIONS` do browser retornava `401 MISSING_API_KEY`, quebrando chamadas da extensão/playground.
- **Decisão:** middleware CORS antes do auth; `OPTIONS` responde **204** com headers; `Access-Control-Allow-Headers: x-api-key, content-type, idempotency-key, accept`.
- **Consequências:** preflight nunca passa pela autenticação; origem ecoada (`Vary: Origin`).
- **Arquivo:** `src/middleware/cors.ts`.

### DEC-008 · Envelope de erro padronizado
- **Status:** aceito
- **Decisão:** todo erro responde `{ "error": { "code", "message", "details"? } }`.
- **Consequências:** `AppError` centraliza status/código; JSON inválido vira `400 VALIDATION_ERROR`.

### DEC-009 · Rate limit em memória
- **Status:** substituída por DEC-026 (apenas os defaults; mecanismo mantido)
- **Decisão:** token bucket **por API key**, configurável por `RATE_LIMIT_PER_S` (60) e `RATE_LIMIT_BURST` (200); headers `RateLimit-Limit/Remaining/Reset`; em `429`, `Retry-After` e `details.retryAfter`.
- **Consequências:** estado não persiste entre restarts e não é compartilhado entre instâncias (adequado ao uso local).

### DEC-010 · Idempotência só nos validadores
- **Status:** aceito
- **Decisão:** `POST /cpf/validar` e `/cnpj/validar` aceitam `Idempotency-Key`; cache em memória por `apiKey|método|rota|chave`, TTL **24h**; só respostas de sucesso (200) são cacheadas.
- **Consequências:** repetir a chamada devolve a mesma resposta; reiniciar a API limpa o cache.

### DEC-011 · Telemetria NDJSON sem dados gerados
- **Status:** aceito
- **Decisão:** eventos em NDJSON no stdout: `request.completed`, `auth.failed`, `rate_limit.exceeded`; desligável com `TELEMETRY_DISABLED=1`.
- **Privacidade:** `auth.failed` registra `reason` e `keyLength`, **nunca o valor da chave**; nenhum dado gerado é logado.
- **Consequências:** logs são consumíveis por ferramentas de linha de comando; falha de telemetria nunca quebra a request.

### DEC-012 · OpenAPI como fonte de docs
- **Status:** aceito
- **Decisão:** spec gerada com `swagger-jsdoc`, servida em `/openapi.json` e Swagger UI em `/docs`.
- **Consequências:** manter anotações nas rotas em sincronia com o código.

### DEC-013 · Extensão MV3 com injeção sob demanda
- **Status:** aceito
- **Decisão:** Manifest V3; permissões `activeTab`, `scripting`, `storage`; **sem** content script permanente e **sem** service worker — o popup orquestra e injeta `content.js` na aba ativa.
- **Consequências:** menos privilégio e menos superfície; funciona só em páginas acessíveis pelo `activeTab`.

### DEC-014 · Configuração local da extensão
- **Status:** aceito
- **Decisão:** `apiKey` e `baseUrl` em `chrome.storage.local` (padrão `http://localhost:3000/v1`), editáveis na página de opções.
- **Consequências:** chave **nunca** é hardcoded no código da extensão.

### DEC-015 · Preenchimento compatível com React/Vue
- **Status:** aceito
- **Decisão:** definir valor pelo **setter nativo** do protótipo (`HTMLInputElement`/`HTMLTextAreaElement`/`HTMLSelectElement`) e disparar `input`, `change` e `blur` (bubbling).
- **Consequências:** frameworks enxergam a mudança; formulários controlados não sobrescrevem o valor.

### DEC-016 · Classificação heurística de campos
- **Status:** aceito
- **Decisão:** classificar por regex sobre `type`, `name`, `id`, `placeholder`, `aria-label`, `autocomplete` e texto do `<label>`; ordem de regras do específico ao genérico; marcar elementos com `data-tiophill-ref`.
- **Consequências:** sem IA/ML; fácil de auditar; falsos positivos/negativos possíveis (ver backlog).

### DEC-017 · Ícone e assets do retrato
- **Status:** aceito
- **Decisão:** o retrato original fica na raiz como **`tiophilllogo.png`**; ícones da extensão (16/32/48/128) são derivados quadrados; o site usa derivado otimizado de 680px em `site/assets/tiophill-portrait.png`.
- **Consequências:** original preservado no repo; derivados evitam servir 1,3 MB na landing.

### DEC-018 · Página de demonstração
- **Status:** aceito
- **Decisão:** `demo/cadastro.html` com os mesmos campos que a extensão reconhece (nome, CPF, nascimento, e-mail, telefone, CEP, número, logradouro, complemento, bairro, cidade, UF).
- **Consequências:** serve de teste manual da extensão; submit mostra o JSON coletado.

### DEC-019 · README na raiz
- **Status:** aceito
- **Decisão:** README em **PT-BR**, cobrindo requisitos, instalação, env, auth, endpoints, rate limit, idempotência, docs, telemetria e extensão.
- **Consequências:** README é o onboarding; `.spec` é o contexto profundo.

### DEC-020 · Site com design system próprio, pixel-retrô, sem sidebar
- **Status:** aceito
- **Contexto:** a mini-site inicial tinha "cara de IA", sidebar e estética genérica.
- **Decisão:** criar design system em `site/styles` (`tokens` → `base` → `components`); estética **pixel-retrô** (sombras duras sem blur, raio zero, fundo quadriculado, destaques amarelos); **sem sidebar**, com **nav horizontal fixa** e estrutura de **landing page**.
- **Consequências:** o dashboard da extensão deve reutilizar esses estilos (ver DEC-024).

### DEC-021 · Tipografia legível
- **Status:** aceito
- **Contexto:** Pixelify Sans em títulos grandes ficou ilegível.
- **Decisão:** **Space Mono** (bold) para títulos e corpo; **Pixelify Sans** apenas em elementos decorativos (wordmark, ícones, números de passo, badge). Hero em `clamp()`; remover o eyebrow "▰ API v1…"; dar respiro entre "Dados de teste." e o destaque amarelo.
- **Consequências:** legibilidade sem perder o tom retrô.

### DEC-022 · Site estático, playground direto na API
- **Status:** aceito
- **Decisão:** site é HTML/CSS/JS estático; o playground faz `fetch` direto do navegador para `http://localhost:3000/v1` com `x-api-key` digitada.
- **Consequências:** depende da API ligada e de CORS habilitado (DEC-007); não há backend próprio para o site.

### DEC-023 · Git e publicação
- **Status:** aceito
- **Decisão:** repositório `https://github.com/dinhoSilwa/tiophill.git`, branch `main`, commits convencionais com `Co-Authored-By`.
- **Consequências:** cada fase é commitada e enviada. *(Atualizado por DEC-035: o site está no GitHub Pages, `/site/`.)*

### DEC-024 · Dashboard/histórico da extensão
- **Status:** aceito (implementado em 2026-11-28)
- **Decisão:** registrar cada preenchimento no fim do `runFill` como evento (`timestamp`, origem/URL, contagens e campos); persistir em `chrome.storage.local` (`tiophill.history`, FIFO ~500); criar `dashboard.html` em aba cheia, aberto por botão no popup, com KPIs, histórico por site, detalhe de campos, filtros/export e limpar; opção de **não** guardar valores.
- **Alternativa considerada:** IndexedDB — escala melhor, mas mais código; adotar só se o histórico crescer.
- **Consequências:** implementado com `extension/history.js` (núcleo testável), `dashboard.{html,css,js}` e gravação no popup. Spec em [../specs/extension-dashboard.md](../specs/extension-dashboard.md).

### DEC-025 · `.spec` como segundo cérebro (SDD)
- **Status:** aceito
- **Decisão:** manter este diretório com contexto, decisões, specs, backlog e handoffs; fluxo **Spec → Drive → Develop**; registrar toda decisão relevante.
- **Consequências:** ao iniciar uma sessão, ler README + handoff + spec da área; ao encerrar, atualizar decisões/backlog e escrever handoff.

### DEC-026 · Defaults de rate limit: 10/s e burst 30
- **Status:** aceito · **Substitui:** DEC-009 (apenas os defaults; mecanismo mantido)
- **Contexto:** com 60/s e burst 200 o limite não disparava em uso normal (~6 req/s), parecendo quebrado. O mecanismo foi verificado: com 2/s e burst 3 a 4ª request vira 429; 400 requests em 166 ms geram 205×200 e 195×429.
- **Decisão:** mudar os defaults para `RATE_LIMIT_PER_S=10` e `RATE_LIMIT_BURST=30`, mantendo tudo configurável por env.
- **Consequências:** loops e rajadas recebem 429 rapidamente; uso humano e a extensão (1 request por preenchimento) não são afetados. README, `.env.example`, site, specs e teste de defaults atualizados.

### DEC-027 · Seed sem chave padrão + chave gerada `tk_`
- **Status:** aceito · **Substitui:** parte de DEC-006 (default `dev-key-123`)
- **Contexto:** em Docker/produção não faz sentido uma chave pública hardcoded; a entrega (SPEC-005 §4) pede geração automática. Créditos não existem (DEC-003).
- **Decisão:** `seedApiKey` (renomeado de `seedDevKey`): com `SEED_API_KEY` preenchida, `INSERT OR IGNORE` e evento `api_key.seeded` (`source: "env"`) quando é nova; sem ela e com banco vazio, gera `tk_` + `randomBytes(24).toString('base64url')`, insere e emite `api_key.generated` (chave exibida uma única vez). Nenhum crédito é gravado.
- **Consequências:** reiniciar não recria a chave gerada; o `.env.example` continua semeando `dev-key-123` em dev; testes definem `SEED_API_KEY` explicitamente. **Arquivos:** `src/db/connection.ts`, `src/index.ts`, `scripts/seed.ts`, `tests/api.test.ts`.

### DEC-028 · CORS por allowlist (`CORS_ORIGINS`) + `/health` público
- **Status:** aceito · **Complementa:** DEC-007
- **Contexto:** refletir qualquer `Origin` funciona em dev, mas em produção a extensão e o site precisam de uma allowlist; a entrega pediu CORS configurável e healthcheck.
- **Decisão:** `createCors` lê `CORS_ORIGINS` (vírgula, `trim`, sem vazios). Lista vazia libera todas; preenchida só permite as cadastradas e retorna `403 CORS_FORBIDDEN` (envelope padrão) para as demais. Requisições sem `Origin` passam. `allowedHeaders`: `content-type, x-api-key, idempotency-key`; `exposedHeaders`: `RateLimit-Limit/Remaining/Reset`, `Retry-After`. `GET /health` responde `{ status, uptime }` antes do auth, sem rate limit.
- **Consequências:** preflight continua antes do auth (DEC-007); healthcheck do Docker e compose usam `/health`. **Arquivos:** `src/middleware/cors.ts`, `src/index.ts`, `.env.example`.

### DEC-029 · Entrega via Docker multi-stage + CI/GHCR
- **Status:** aceito
- **Decisão:** empacotar em `oven/bun:1.3-slim` (build com `bun install --frozen-lockfile` + `bun run build`; runtime com `dist/`, `node_modules/` e os JSONs de `data/`); container endurecido (`read_only`, `tmpfs /tmp`, `no-new-privileges`, `cap_drop ALL`, memória 512M) e volume `./data-db` para o SQLite/WAL. CI em push/PR (`typecheck`, `test`, `build`); release em tags `v*` publica no GHCR com tags semver + `latest` e cache GHA.
- **Consequências:** imagem em `ghcr.io/dinhosilwa/tiophill` (minúsculo); o release normaliza `GITHUB_REPOSITORY` para minúsculas. Build e execução validados localmente (read-only, volume persistente, `/health`, healthcheck `healthy`). **Arquivos:** `Dockerfile`, `.dockerignore`, `docker-compose.yml`, `.github/workflows/ci.yml`, `.github/workflows/release.yml`, README.

### DEC-030 · Named volume para o estado gravável (`tiophill-data`)
- **Status:** aceito · **Complementa:** DEC-029
- **Contexto:** com bind mount `./data-db:/app/data-db`, o Dokploy materializa o diretório em `/etc/dokploy/compose/.../code/data-db` como `root:root`; o container roda como `bun` (uid 1000) com `read_only: true` e falha com `SQLITE_CANTOPEN` (errno 14) em crash loop. Exigir `chown` manual em cada host é fricção inaceitável.
- **Decisão:** usar o **named volume** `tiophill-data:/app/data-db` (declarado no compose com `name: tiophill-data`) em vez de bind mount. Docker inicializa o volume copiando conteúdo e ownership de `/app/data-db` da imagem, que já é `bun:bun` (Dockerfile). Sem `chown`, portável entre laptop, Dokploy e CI; o campo "Volumes / Mounts" da UI do Dokploy fica vazio.
- **Consequências:** o banco não fica visível numa pasta do host — backup/inspeção por `docker volume inspect` e `docker run --rm -v tiophill-data:/data ... tar`. Bind mount continua possível, mas exige `chown -R 1000:1000`. **Arquivos:** `docker-compose.yml`, `README.md`.

### DEC-031 · Telemetria nunca registra a API key
- **Status:** aceito · **Complementa:** DEC-011
- **Contexto:** `request.completed` e `rate_limit.exceeded` gravavam a chave completa no NDJSON do stdout, vazando a credencial para `docker logs` e para a plataforma de deploy.
- **Decisão:** logar `apiKeyFingerprint` (`sha256(key)` truncado em 12 hex), nunca a chave. A única exceção permanece `api_key.generated`, que exibe a chave uma vez para o operador capturá-la.
- **Consequências:** os logs correlacionam requests sem expor o segredo; o campo `apiKey` deixa de aparecer nesses eventos. **Arquivos:** `src/utils/fingerprint.ts`, `src/middleware/requestLogger.ts`, `src/middleware/rateLimit.ts`.

### DEC-032 · Produção: porta 3000 só no loopback + `pull_policy: always`
- **Status:** aceito · **Complementa:** DEC-028/029/030
- **Contexto:** a API é exposta por domínio com HTTPS (Traefik). Publicar `3000:3000` deixava a API acessível direto por `http://IP:3000`, sem TLS; e `docker compose up` não re-puxa uma imagem `latest` já em cache, então redeploys ficavam na imagem antiga.
- **Decisão:** publicar a porta somente em `127.0.0.1:3000:3000` (acesso público só pelo proxy TLS) e usar `pull_policy: always` no serviço. Entrega por tag (`v*`) → GHCR → redeploy (webhook do Dokploy guardado localmente em `.env`, ignorado pelo Git).
- **Consequências:** o `x-api-key` só trafega cifrado; todo redeploy puxa a imagem nova. Desenvolvimento local segue acessando `localhost:3000`. **Arquivos:** `docker-compose.yml`, `.env` (local, ignorado).

### DEC-033 · Escolhas do painel de histórico (SPEC-004)
- **Status:** aceito · **Complementa:** DEC-024
- **Decisão:** (1) guardar **valores** dos campos por padrão, com toggle "Guardar valores" (dados são sintéticos); (2) retenção **configurável**, padrão 500 (limite 2000), FIFO em `tiophill.history`; (3) export em **JSON** nesta versão (CSV fora); (4) **gráfico** de 14 dias em CSS puro; (5) painel em aba cheia via `chrome.tabs.create` (sem `web_accessible_resources`); (6) gravação no **popup** (sem service worker — BL-13 fica adiado); (7) escrita via `withHistory`, fila RMW única por contexto, com fallback de cota.
- **Justificativa:** valores sintéticos e locais tornam o toggle suficiente para privacidade; 500 eventos cabem folgado na cota (~10 MB); CSS puro evita dependências na extensão.
- **Consequências:** `extension/history.js`, `dashboard.{html,css,js}`, `popup.js` (recordFill), `content.js` (`label` + `filledRefs`), manifest 0.2.0. Testes puros em `tests/history.test.js`. Validação manual no Chrome segue como BL-03.

### DEC-034 · Portabilidade de runtime: Node + Bun (SPEC-006)
- **Status:** implementado · **Revisa:** DEC-004 (Bun como stack obrigatória)
- **Decisão:** API e testes rodam em Bun ≥ 1.3 **e** Node ≥ 22, com Bun como caminho rápido opcional. Implementado com: driver SQLite plugável (`src/db/driver.ts` — `bun:sqlite` no Bun, `node:sqlite` no Node), testes em `vitest`, lane Node via `tsx` (`dev:node`/`start:node`/`seed:node`), `.env` via `process.loadEnvFile()` (sem `dotenv`), mantido só `bun.lock`, Docker mantido em Bun e CI com matrix Bun + Node 22/24.
- **Justificativa:** pedido do usuário para não ficar acoplado ao Bun; o acoplamento real era raso (1 import `bun:sqlite` + `bun:test`).
- **Consequências:** ver [SPEC-006](../specs/runtime-portability.md). `build` segue Bun (Docker) e não há build Node compilado — `tsx` cobre o lane Node, por causa dos imports relativos sem extensão.

### DEC-035 · Distribuição da extensão via GitHub Release (download + página de releases)
- **Status:** implementado (2026-11-28) · **Atualiza:** DEC-023 (site não hospedado)
- **Contexto:** a extensão é instalada por sideload (sem Web Store); o usuário pediu download pelo próprio site e, depois, também acesso à página de Release ("as duas opções"). Versionar binário no repositório engorda o Git e desatualiza.
- **Decisão:** o job `extension` do `release.yml` empacota a pasta `extension/` em `tiophill-extension.zip` (nome **fixo**) e publica no Release da tag `v*` via `softprops/action-gh-release`. Site e README usam a URL estável `.../releases/latest/download/tiophill-extension.zip` para download direto; o site também linka `.../releases/latest` (página de releases, nova aba). O site é publicado no GitHub Pages (`/site/`).
- **Consequências:** o download só existe depois do primeiro Release com o asset (tag `v1.0.2` validada, zip com ~60 KB); a URL estável exige o nome fixo do asset; não há binário versionado no repo. **Arquivos:** `.github/workflows/release.yml`, `site/index.html`, `README.md`, [../specs/ci-docker.md](../specs/ci-docker.md) §8, [../specs/site.md](../specs/site.md).
