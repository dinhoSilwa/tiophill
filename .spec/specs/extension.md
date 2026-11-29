# SPEC — Extensão Chrome (preenchimento de formulários)

- **ID:** SPEC-002 · **Status:** implementado (MVP) · **Atualizado:** 2026-11-28
- **Código:** `extension/manifest.json`, `extension/popup.html`, `extension/popup.js`, `extension/content.js`, `extension/options.html`, `extension/options.js`, `extension/history.js`, `extension/dashboard.html`, `extension/dashboard.css`, `extension/dashboard.js`, `extension/icons/*`
- **Limitação de validação:** o MVP foi validado por sintaxe/manifest, **não** por uso real em navegador nesta sessão (BL-13).

## Objetivo

Identificar os campos de um formulário na aba ativa e preenchê-los com uma **pessoa sintética coerente** obtida da API tiophill.

## Arquitetura

- **Manifest V3**, sem service worker e sem content script permanente.
- O **popup** orquestra tudo; o `content.js` é injetado sob demanda na aba ativa.
- A API key e a base URL ficam em `chrome.storage.local`.

### Permissões

| Permissão | Uso |
|---|---|
| `activeTab` | acessar a aba ativa após clique do usuário |
| `scripting` | injetar `content.js` na aba ativa |
| `storage` | guardar `apiKey` e `baseUrl` |

`host_permissions`: `http://localhost:3000/*` e `http://127.0.0.1:3000/*`.

## Configuração

Chaves em `chrome.storage.local`:

| Chave | Padrão | Tela |
|---|---|---|
| `apiKey` | `''` | Opções |
| `baseUrl` | `http://localhost:3000/v1` | Opções |
| `tiophill.history` | `[]` | Painel (gravação no popup) |
| `tiophill.settings` | `{ storeValues: true, retention: 500 }` | Painel |

Opções **e** popup normalizam `baseUrl`: removem barras finais e garantem o sufixo `/v1` (adicionado se faltar). O popup normaliza em leitura, então valores salvos antes da v0.1.1 também funcionam. A chave **nunca** é hardcoded (DEC-014).

## Fluxo de preenchimento

1. Usuário abre o popup e clica em **"Preencher formulário"**.
2. Popup lê as settings; se não houver `apiKey`, orienta a configurar.
3. Consulta a aba ativa (`chrome.tabs.query({ active, currentWindow })`).
4. Injeta `content.js` (`chrome.scripting.executeScript`). Se falhar, mostra "Não consigo acessar esta página.".
5. Envia `TIOPHILL_SCAN`; recebe os campos classificados.
6. Filtra campos com `kind`; se nenhum, mostra "Nenhum campo reconhecido nesta página.".
7. `GET {baseUrl}/pessoas` com `x-api-key` (e orientação extra em 401).
8. Monta as atribuições (`buildAssignments`) e envia `TIOPHILL_FILL`.
9. Exibe "Preenchidos X de Y campo(s)." ou a mensagem de erro.

### Contrato de mensagens

| Tipo | Direção | Payload → resposta |
|---|---|---|
| `TIOPHILL_SCAN` | popup → content | `{ fields: [{ ref, kind, type, label }] }` (`kind` pode ser `null`; `label` = rótulo curto, 40 chars) |
| `TIOPHILL_FILL` | popup → content | `{ assignments: [{ ref, value }] }` → `{ filled: number, filledRefs: string[] }` |

`filledRefs` lista apenas os refs efetivamente preenchidos (SELECT sem opção correspondente fica de fora) e alimenta o histórico — ver [extension-dashboard.md](extension-dashboard.md).

`ref` é um contador por página aplicado a `data-tiophill-ref`; refs são recriados a cada scan.

## Classificação de campos

Sinais lidos (concatenados, minúsculos): `type`, `name`, `id`, `placeholder`, `aria-label`, `autocomplete` e texto de `<label>` (via `labels`, `label[for]`, ou `<label>` ancestral).

Somente elementos **visíveis**, habilitados e não `readOnly`; `INPUT` de tipos preenchíveis (`text, email, tel, search, url, number, date, month, password, ''`), `TEXTAREA` e `SELECT`.

Regras em ordem (primeira que casar vence):

1. `cardCvv` — cvv/cvc/código de segurança
2. `cardExpiry` — validade/expiry/vencimento
3. `cardName` — titular/nome no cartão/cardholder
4. `cardNumber` — cartão/card number/credit card
5. `cnpj`
6. `cpf`
7. `email` (ou `type=email`)
8. `phone` (ou `type=tel`; telefone/fone/celular/whatsapp/mobile)
9. `birthdate` (ou `type=date`; nascimento/birth/dob)
10. `cep` (cep/postal/zip)
11. `bairro`
12. `complemento`
13. `numero`
14. `cidade`
15. `uf` (uf/estado/state)
16. `logradouro` (logradouro/endereço/rua/street/address/avenida)
17. `lastName` (sobrenome/surname/last name)
18. `firstName` (primeiro nome/first name/given name)
19. `fullName` (nome/name/full name/completo)

Campos que não casam ficam com `kind: null` e não são preenchidos.

## Mapeamento kind → pessoa

| kind | Origem | Transformação |
|---|---|---|
| `cpf` | `cpfFormatado` | — |
| `fullName` | `nome` | — |
| `firstName` | 1ª palavra de `nome` | — |
| `lastName` | demais palavras de `nome` | — |
| `email` | `contatos.email` | — |
| `phone` | `contatos.telefone` | remove prefixo `+55` |
| `cep` | `endereco.cep` | 8 dígitos |
| `logradouro` | `endereco.logradouro` | — |
| `numero` | `endereco.numero` | — |
| `complemento` | `endereco.complemento` | ignorado se nulo |
| `bairro` | `endereco.bairro` | — |
| `cidade` | `endereco.cidade` | — |
| `uf` | `endereco.uf` | — |
| `birthdate` | `dataNascimento` | `type=date` → `AAAA-MM-DD`; senão `DD/MM/AAAA` |

**Não preenchidos hoje:** `cardNumber`, `cardExpiry`, `cardCvv`, `cardName` (classificados, mas sem mapeamento — pendente BL-04). `cnpj` também é classificado sem fonte (pessoa não traz CNPJ).

## Escrita de valor (React/Vue)

- Usa o **setter nativo** do protótipo do elemento.
- Dispara `input`, `change` e `blur` com `bubbles: true`.
- Em `SELECT`, escolhe a opção cujo `value` **ou** texto coincide (case-insensitive); se não houver, pula o campo.

## Estados de erro (UI)

| Situação | Mensagem |
|---|---|
| Sem API key | "Defina a API key nas opções." |
| Sem aba ativa | "Nenhuma aba ativa." |
| Injeção bloqueada | "Não consigo acessar esta página." |
| Nenhum campo reconhecido | "Nenhum campo reconhecido nesta página." |
| Nada a preencher | "Nada a preencher." |
| 401 na API | mensagem da API + "— confira a API key nas opções." |
| Sucesso | "Preenchidos X de Y campo(s)." |

## Critérios de aceite

- [x] Manifest V3 carrega com ícones 16/32/48/128.
- [x] Popup injeta, escaneia, busca pessoa e preenche na demo.
- [x] Selects de UF são preenchidos por texto.
- [x] Campos do formulário recebem eventos `input`/`change`.
- [x] Erros de rede/auth são exibidos no popup.
- [ ] **Validação manual no Chrome** (abrir `chrome://extensions`, carregar `extension/`, testar na demo) — BL-13.

## Fora de escopo (agora)

- Histórico/painel — **implementado** em [extension-dashboard.md](extension-dashboard.md) (SPEC-004, v0.2.0).
- Preenchimento de cartão/CNPJ (BL-04/BL-15).
- UI de seleção manual de campos.
- Preencher múltiplas pessoas ou gerar por campo.
- Testes automatizados da extensão (BL-06).
