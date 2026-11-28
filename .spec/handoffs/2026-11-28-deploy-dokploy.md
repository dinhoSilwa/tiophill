# HO-003 — Handoff de 2026-11-28 (deploy Dokploy + named volume)

- **Autor:** sessão Claude Code
- **Estado:** deploy no Dokploy estabilizado. O crash loop `SQLITE_CANTOPEN` foi resolvido trocando o bind mount por named volume (DEC-030).
- **Como retomar:** ler `../README.md` → este handoff → [../specs/ci-docker.md](../specs/ci-docker.md).

## Sintoma

Container em crash loop a cada ~60s com:

```
SQLiteError: unable to open database file
errno: 14 (SQLITE_CANTOPEN)
  at createDb (...)
```

## Diagnóstico

- `docker inspect tiophill` → mount do tipo **bind**: source `/etc/dokploy/compose/demandas-tiophill-u71esw/code/data-db` → `/app/data-db` (rw).
- `ls -ldn` no source → `drwxr-xr-x 2 0 0` (**root:root**).
- A imagem roda como `bun` (uid 1000) e o compose usa `read_only: true`; sem permissão no diretório root-owned, o SQLite não consegue criar `app.db`.

Causa raiz: o bind mount `./data-db` do compose é materializado pelo Dokploy como root-owned. A "solução" antiga era `chown -R 1000:1000` + restart — fricção manual a cada host/deploy.

## Decisão e correção (DEC-030)

Trocar o bind mount por **named volume**:

```yaml
    volumes:
      - tiophill-data:/app/data-db
# ...
volumes:
  tiophill-data:
    name: tiophill-data
```

Docker inicializa o volume copiando conteúdo **e ownership** de `/app/data-db` da imagem, que o `Dockerfile` já cria como `bun:bun`. Resultado: escrita funciona em qualquer host (laptop, Dokploy, CI) **sem chown**.

## Verificação

```bash
docker compose config -q          # compose válido
docker compose up -d
docker volume inspect tiophill-data
docker run --rm -v tiophill-data:/data busybox ls -ln /data   # 1000 1000
docker logs tiophill | grep -E "api_key.(generated|seeded)|CANTOPEN"
curl -fsS http://localhost:3000/health
docker restart tiophill && curl -fsS -H "x-api-key: <tk_…>" http://localhost:3000/v1/cpf   # persistência
```

## No Dokploy

1. Atualizar o compose (push no repo) e fazer **redeploy**.
2. Deixar o campo **Volumes / Mounts** da UI **vazio** — o volume é declarado no compose.
3. Conferir logs sem `SQLITE_CANTOPEN`, container `healthy` e `/health` 200.
4. Opcional: remover o diretório root-owned antigo `/etc/dokploy/compose/demandas-tiophill-u71esw/code/data-db` (não é mais usado).

## Mudanças

- `docker-compose.yml`: bind mount → named volume `tiophill-data` + `volumes:` de topo.
- `README.md`: compose e `docker run` com named volume; seções "Persistência e backup" e "Solução de problemas: `SQLITE_CANTOPEN`".
- `.spec`: DEC-030, SPEC-005 §3/conflitos, este handoff, backlog.

Sem mudança de código, testes ou imagem — a imagem `ghcr.io/dinhosilwa/tiophill:latest` atual já funciona com named volume.

## Pendências

- **BL-03:** validar a extensão manualmente no Chrome.
- **BL-10:** renomear `C:\Projetcs\tiofill` → `tiophill` (bloqueado enquanto a pasta estiver em uso).
- Confirmar no Dokploy que o redeploy ficou `healthy` após o push.
