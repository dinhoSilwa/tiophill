# HO-004 — Handoff de 2026-11-28 (camada de segurança + deploy v1.0.1)

- **Autor:** sessão Claude Code
- **Estado:** vazamento da API key na telemetria corrigido; imagem `v1.0.1` publicada e rodando no Dokploy; chave vazada rotacionada; porta 3000 restrita ao loopback; site no GitHub Pages.
- **Como retomar:** ler `../README.md` → este handoff → [../context/decisions.md](../context/decisions.md) (DEC-031/032).

## O que foi feito

1. **Vazamento corrigido (DEC-031):** `request.completed` e `rate_limit.exceeded` logavam a chave completa. Agora usam `apiKeyFingerprint` (`sha256` truncado). Teste `tests/security.test.ts` garante que o stdout não contém a chave. Única exceção: `api_key.generated` (uma vez, no boot).
2. **Release `v1.0.1`:** tag enviada → release `46201287284` verde; GHCR com `1.0.1`, `1.0`, `latest` (mesmo digest `sha256:1ed4084…`). CI verde.
3. **`pull_policy: always`** no compose (commit `3f4dba4`) — `docker compose up` não re-puxa `latest` em cache; sem isso o redeploy ficava na imagem antiga.
4. **Porta 3000 → `127.0.0.1:3000:3000`:** acesso público só pelo domínio + HTTPS (Traefik/Let's Encrypt). Fecha o acesso direto por `http://IP:3000`.
5. **Rotação da chave vazada:** manual, no container (`DELETE`/`INSERT` via `bun -e` + restart). Verificado: chave nova 200, antiga 401. Sobrevive a redeploys (named volume).
6. **Webhook do Dokploy** salvo em `.env` (`DOKPLOY_WEBHOOK_URL`), que está no `.gitignore` e no `.dockerignore`.
7. **Site:** GitHub Pages em modo legacy (`main` /). Landing em `/tiophill/site/`, demo em `/tiophill/demo/cadastro.html`, 200 + HTTPS forçado.
8. **Extensão:** `baseUrl` passou a ser normalizado (garante o sufixo `/v1`), versão `0.1.1`. Antes, `https://dominio` (sem `/v1`) chamava `/pessoas` na raiz e retornava 404.

## Verificação

- Log do container passou de `"apiKey"` para `"apiKeyFingerprint"` (imagem nova confirmada).
- Imagem publicada testada localmente: chamada autenticada gera `apiKeyFingerprint`, **0** ocorrências da chave crua.
- `docker compose config -q` ok; CI do commit `3f4dba4` verde.

## Pendências

- **BL-03:** validar a extensão no Chrome; atualizar API key nova e `baseUrl` para `https://SEU-DOMINIO/v1`.
- **CORS:** se usar a extensão, incluir `chrome-extension://<ID>` em `CORS_ORIGINS`.
- **BL-11:** rotação/gestão de chaves ainda manual (sem endpoint).
- **Site público:** playground/docs apontam para `http://localhost:3000`; trocar pelo domínio da API para funcionar fora da máquina local. Opcional: custom domain (CNAME).
- **BL-10:** renomear `C:\Projetcs\tiofill` → `tiophill` (bloqueado com a pasta em uso).

## Próximo passo recomendado

1. Validar a extensão no Chrome contra o domínio HTTPS (BL-03).
2. Retomar o dashboard da extensão (SPEC-004 / BL-01).
