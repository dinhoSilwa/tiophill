# SPEC — Painel/histórico da extensão

- **ID:** SPEC-004 · **Status:** implementado (validação manual no Chrome pendente — BL-03) · **Atualizado:** 2026-11-28
- **Decisões relacionadas:** DEC-024 (aceito), DEC-033
- **Arquivos:** `extension/history.js` (núcleo), `extension/dashboard.html`, `extension/dashboard.css`, `extension/dashboard.js`, `extension/popup.html`, `extension/popup.js`, `extension/content.js`, `extension/options.html`, `extension/options.js`, `extension/manifest.json` (0.2.0), `tests/history.test.js`

## Problema

Sem painel, a extensão preenche e esquece: não dá para revisar **o que foi preenchido, onde, quando e quais campos** nem medir o uso.

## Objetivos (entregues)

1. Registrar cada preenchimento bem-sucedido como evento local.
2. Página administrativa em aba cheia com KPIs, gráfico de 14 dias, histórico por dia e detalhe de campos.
3. Buscar/filtrar, exportar e limpar o histórico.
4. Privacidade: dados sintéticos, tudo local; opção de **não** guardar valores.

## Não-objetivos

- sincronizar histórico entre dispositivos/navegadores;
- enviar histórico para o backend;
- dashboard web fora da extensão;
- edição dos dados gerados.

## Fluxo

1. Usuário preenche um formulário pelo popup.
2. No sucesso, `popup.js` grava um evento (`recordFill` → `addEvent`) **antes** de exibir a mensagem de sucesso.
3. Popup tem o link **"Abrir painel"** (sempre visível); Opções também linkam o painel.
4. `chrome.tabs.create({ url: chrome.runtime.getURL('dashboard.html') })` abre `chrome-extension://<ID>/dashboard.html`.
5. Painel lê o storage, agrega e escuta `chrome.storage.onChanged` para atualizar ao vivo.

## Contrato de dados

`TIOPHILL_SCAN` agora devolve `{ ref, kind, type, label }` (`label` curto, 40 chars, de `<label>`/placeholder/aria-label/name/id).
`TIOPHILL_FILL` devolve `{ filled, filledRefs }` — `filledRefs` permite registrar **somente** os campos efetivados (SELECTs sem opção correspondente ficam de fora).

### Modelo do evento

```json
{
  "id": "fill_m3v9x4_a1b2c3",
  "at": "2026-11-28T14:03:00.000Z",
  "origin": "http://localhost:5500",
  "url": "http://localhost:5500/demo/cadastro.html",
  "title": "Cadastro — demo tiophill",
  "scan": 12,
  "matched": 12,
  "filled": 11,
  "storeValues": true,
  "fields": [
    { "kind": "fullName", "label": "Nome completo", "value": "Mariana Costa Ferreira" },
    { "kind": "cpf", "label": "CPF", "value": "529.982.247-25" }
  ]
}
```

- `fields` = interseção de `assignments` com `filledRefs`, juntando `kind`/`label` do scan por `ref`.
- Com `storeValues: false`, `value` é omitido na gravação; eventos antigos não são alterados.
- Cap defensivo de 100 campos por evento.

## Armazenamento

- `chrome.storage.local`: `tiophill.history` (array, mais novo primeiro) e `tiophill.settings` (`{ storeValues, retention }`).
- FIFO: retenção padrão **500**, configurável 50–2000; truncamento no fim do array.
- Escrita via `withHistory(mutator)`: fila de promise + re-leitura dentro do lock (serializa RMW no contexto). Entre contextos (popup × painel) é last-write-wins; o painel mitiga com `storage.onChanged`.
- Em `QUOTA_BYTES` (~10 MB), descarta metade e tenta uma vez.
- Sem permissão nova (`storage` já existia), sem service worker, sem `web_accessible_resources`.
- Índice/IndexedDB não são necessários nesta escala (DEC-024 mantém a alternativa adiada).

## Painel

- Cabeçalho pixel-retrô com marca, nav (Painel / Opções / Fechar aba).
- **KPIs:** formulários, campos preenchidos, sites distintos, último preenchimento (relativo + absoluto no `title`).
- **Gráfico:** 14 dias, barras em CSS puro, com `title`/`aria-label` por dia.
- **Histórico:** agrupado por dia (Hoje/Ontem/data longa), `<details>` expansível com hora, título (fallback origem), `X/Y campo(s)` e linhas `label → value` (`(valor não armazenado)` quando ausente).
- **Ações:** busca (título/URL/origem/label/valor/kind), filtro por site, exportar JSON (Blob + download, UTF-8), limpar com confirmação.
- **Preferências:** toggle "Guardar valores" e retenção (não retroativos).
- Renderização usa somente `textContent`/`createElement` — dados de páginas nunca viram HTML.
- CSS adaptado de `site/styles` **sem fontes remotas** (fallback monoespaçado).

## Critérios de aceite

Código entregue; validação manual no Chrome pendente (BL-03).

- [ ] Um preenchimento na demo aparece no painel em < 1s após concluir.
- [ ] Histórico persiste ao fechar o popup e reiniciar o Chrome.
- [ ] Limite FIFO respeitado (500).
- [ ] Painel abre como aba `chrome-extension://…/dashboard.html` pelo popup.
- [ ] "Limpar histórico" remove tudo após confirmação.
- [ ] Funciona sem a API ligada (leitura local).
- [ ] Layout responsivo e consistente com o design pixel-retrô.

Testes automatizados do núcleo: `tests/history.test.js` (agrupamento, KPIs, janela de 14 dias, busca/filtro, formatação, truncamento).

## Questões decididas (DEC-033)

1. Guardar **valores** por padrão, com toggle — decisão do usuário.
2. Não registrar tentativas com erro.
3. Export em **JSON** (CSV fica fora).
4. Atalho de teclado (`chrome.commands`) fica em BL-08.
5. Retenção configurável (padrão 500).
