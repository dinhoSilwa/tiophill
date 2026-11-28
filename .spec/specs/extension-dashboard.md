# SPEC (proposta) — Painel/histórico da extensão

- **ID:** SPEC-004 · **Status:** proposto (aguardando aprovação) · **Atualizado:** 2026-11-28
- **Decisão relacionada:** DEC-024
- **Arquivos previstos:** `extension/dashboard.html`, `extension/dashboard.js`, `extension/popup.html` (botão), `extension/popup.js` (gravação), `extension/content.js` (label no scan), `extension/manifest.json` (se necessário)

## Problema

Hoje a extensão preenche e esquece. O usuário não consegue revisar **o que foi preenchido, onde, quando e quais campos** — nem medir o uso.

## Objetivos

1. Registrar cada preenchimento bem-sucedido como um evento local.
2. Oferecer uma **página administrativa** (aba cheia) com visão ampla: KPIs, histórico por site/dia e detalhe de campos.
3. Permitir buscar/filtrar, exportar e limpar o histórico.
4. Preservar privacidade: valores sintéticos, mas URLs podem ser sensíveis — opção de não guardar valores.

## Não-objetivos

- sincronizar histórico entre dispositivos/navegadores;
- enviar histórico para o backend;
- dashboard web fora da extensão;
- edição dos dados gerados.

## Fluxo de uso

1. Usuário preenche um formulário pelo popup.
2. No sucesso, o popup grava um evento no histórico local.
3. Popup exibe o botão **"Abrir painel / Histórico"**.
4. Clique abre `dashboard.html` em **aba normal** do Chrome (`chrome-extension://<id>/dashboard.html`).
5. No painel: KPIs, filtro, lista expansível, exportar e limpar.

## Modelo do evento (rascunho)

```json
{
  "id": "fill_1712345678901",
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
    { "kind": "cpf", "label": "CPF", "value": "529.982.247-25" },
    { "kind": "uf", "label": "UF", "value": "SP" }
  ]
}
```

- `scan` = campos vistos; `matched` = com `kind`; `filled` = atribuições efetivadas.
- `fields` = apenas os campos preenchidos, juntando `kind` (do scan) com `value` (das atribuições).
- Para exibir nome do campo, o `TIOPHILL_SCAN` deve passar a devolver também um **`label` curto** (texto do `<label>`/placeholder, truncado) — mudança pequena no `content.js`.
- Com `storeValues: false`, `value` é omitido (guardam-se apenas `kind`/`label`).

## Armazenamento

- **Escolha:** `chrome.storage.local`, chave única `tiophill.history` (array), **FIFO com limite ~500 eventos**.
- Sem permissão nova; compartilhado entre popup e dashboard; sem service worker.
- Escrita: no `runFill`, após sucesso (ler array, `unshift`, truncar, salvar).
- Alternativa: **IndexedDB** se o histórico crescer ou precisar de consultas — decidir depois de medir (DEC-024).
- Riscos: cota do `storage.local`; dados somem ao desinstalar a extensão; escritas concorrentes são improváveis (um popup por vez), mas usar leitura-modificação-escrita atômica em uma função única.

## Painel (UI)

Reutilizar o design system de `site/styles` (copiar/adaptar `tokens`, `base`, `components` para a extensão; sem sidebar, nav horizontal fixa).

1. **Cabeçalho:** marca tiophill, link para Opções, botão "Fechar/Voltar".
2. **KPIs:** total de preenchimentos, total de campos preenchidos, sites distintos, último preenchimento (data relativa + absoluta).
3. **Filtros (MVP2):** busca por site/título, filtro por origem, período.
4. **Histórico:** agrupado por dia (mais recente primeiro); cada item mostra hora, site/título, `X/Y` campos; clique expande a lista de campos (`label → value`, valor oculto se não armazenado).
5. **Ações:** exportar JSON (MVP2: CSV), limpar histórico (com confirmação), estado vazio explicativo.
6. **Preferências:** toggle "guardar valores dos campos" (padrão a definir) e tamanho do histórico.

## Privacidade

- Valores são sintéticos, mas **URLs/origens revelam sites**; manter tudo local.
- Toggle para não armazenar valores; exclusão total a um clique.
- Nenhum envio de histórico para a API.

## Fases

- **MVP1:** gravação no popup + `dashboard.html` com KPIs, lista expansível e limpar.
- **MVP2:** busca/filtros, exportar JSON/CSV, toggle de valores e retenção.
- **MVP3:** gráfico por dia, agregações por site, atalho de teclado, captura em background (service worker) se necessário.

## Critérios de aceite (MVP1)

- [ ] Um preenchimento na demo aparece no painel em < 1s após concluir.
- [ ] Histórico persiste ao fechar o popup e reiniciar o Chrome.
- [ ] Limite FIFO respeitado (ex.: 500).
- [ ] Painel abre como aba `chrome-extension://…/dashboard.html` pelo popup.
- [ ] "Limpar histórico" remove tudo após confirmação.
- [ ] Funciona sem a API ligada (leitura local).
- [ ] Layout responsivo e consistente com o design pixel-retrô.

## Questões abertas

1. Guardar **valores** por padrão? (sugestão: sim, com toggle; ou não, mais privado)
2. Registrar também tentativas **com erro** (ex.: API fora)? (sugestão: não no MVP)
3. Formato de export: JSON agora, CSV depois?
4. Adicionar atalho de teclado (`chrome.commands`) já no MVP2?
5. Retenção fixa em 500 ou configurável?
