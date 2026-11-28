# Design

## Context

See `proposal.md` for motivation. Current state:
- `www/docker-compose.yml` (base): `www` + `admin` + `applier`, named volume `whitelist-data` at `/data`, no compose networks (default), no healthchecks.
- `www/docker-compose.labserv001.yml` (override): pins `image: registry:5000/mc-{www,admin,applier}:${WWW_TAG:-latest}`, `www` publishes `8080:4321`, `admin` binds `127.0.0.1:8081:4321`, `applier` mounts host `rcon.env :ro`.
- Reference `~/projects/net.chrislabs/www/compose.yaml`: `www` (nginx, `expose: 80`, `wget` healthcheck) + `cloudflare` (one-shot, no command) + `www_cloudflare` (same image, same `./.cloudflare:/home/nonroot/.cloudflared` bind, `tunnel run www_chrislabs_net`, `networks: [www]`); `mise deploy` = `up --build -d --force-recreate www www_cloudflare`. `.cloudflare/` is gitignored, flat layout, host-only.
- Key difference: reference target is `http://www:80`; here SSR is `http://www:4321` on `node:22-alpine` (no `wget` guaranteed).

## Goals / Non-Goals

**Goals:**
- Paridad de patron: dos servicios (`cloudflare` efimero + `www_cloudflare` persistente) compartiendo un solo bind de credenciales.
- Ingress publico solo por tunel en `labserv001`; cero puertos host para `www`.
- Mantener el flujo `registry:5000` existente (build/push/pull); el sidecar no se construye.

**Non-Goals:**
- No exponer `admin` por el tunel (sigue loopback; segundo hostname + Access queda fuera).
- No tocar PaperMC, `server/scripts/`, playit.gg/Portwarp del juego ni `SERVERS_JSON`/whitelist.
- No elegir plan de tags (`latest` vs fechados) ni rotar secretos existentes.

## Decisions

1. **Ambos servicios en el override `labserv001`, no en el base.**
   Rationale: dev local sigue con puertos directos sin friccion de tunel. Alternative: base — rechazado, obligaria a credenciales hasta para `npm run dev`.
2. **Mismo bind, misma imagen, comandos distintos.**
   `cloudflare`: sin `command`, sin `restart`, sin `networks` obligatorias — solo `image: cloudflare/cloudflared:2026.10.7` + bind. `www_cloudflare`: misma imagen + mismo bind + `restart: unless-stopped` + `command: tunnel run <TUNEL>` + red comun. Alternative: volumen nombrado — rechazado, el patron referencia usa bind plano y `docker compose run --rm` lo espera en `./.cloudflare`.
3. **Red comun nueva para `www` + `www_cloudflare`.**
   Rationale: hoy no hay `networks`; sin red compartida `http://www:4321` no resuelve desde el sidecar. Se anade red (p. ej. `mcweb`) y se adjunta `www` en el override. `admin`/`applier` no necesitan entrar. Alternative: `network_mode: service:www` — rechazado, acopla ciclo de vida.
4. **Ingress a `http://www:4321`.**
   Rationale: SSR escucha `4321` (`HOST=0.0.0.0 PORT=4321`). El `config.yml` del tunel declara `hostname -> http://www:4321` + `catch-all 404`. Alternative: apuntar a host-puerto publicado — rechazado, contradice "sin puertos publicos".
5. **`www` pasa a `expose: 4321` + healthcheck SSR en el override.**
   Rationale: paridad con referencia (`expose` + chequeo) y base para `depends_on`/diagnostico. `node:22-alpine` no trae `wget` como nginx: usar `node -e fetch` o `curl` segun disponibilidad, o `CMD-SHELL` contra `/` esperando 200. Alternative: sin healthcheck — rechazado, el tunel arrancaria contra app fria sin diagnostico.
6. **Ignores: `.cloudflare/` fuera de git y de imagen.**
   Anadir a `.gitignore` raiz (`www/.cloudflare/`) y a `www/.dockerignore` (`.cloudflare`). `- Alternative: permitir `.cloudflare/config.yml` de ejemplo — rechazado, riesgo de cometer IDs reales; documentar ejemplo inline en README en su lugar.
7. **`mise run www:deploy` = pull + up de `www www_cloudflare` en `labserv001`.**
   Rationale: espejo de `mise deploy` de referencia pero sin `--build` (aqui las imagenes vienen de `registry:5000` via `www:build/push`). Provisioning (`login/create/route`) queda como comandos documentados con `run --rm cloudflare`, no como tarea con secretos en logs.

## Risks / Trade-offs

- [Risk] `node:22-alpine` sin `wget` rompe healthcheck copiado de nginx → Mitigation: healthcheck SSR con `node/fetch` o endpoint `/` 200, verificado en build.
- [Risk] Dos cambios (`www-ops` pendiente + este) definen delivery y pueden colisionar al sincronizar → Mitigation: esta capacidad es `www-cloudflare` separada; al archivar, fusionar en `www-ops` si ya existe como spec principal.
- [Risk] Nombre de tunel/hostname aun sin decidir bloquea `route dns` → Mitigation: placeholder `<TUNEL>`/`<HOSTNAME>` en artefactos; el deploy real espera decision (ver Open Questions).
- [Risk] `config.yml` con `service: http://www:4321` mal escrito deja tunel "conectado pero 502" → Mitigation: tarea de verificacion `curl` interno + `cloudflared tunnel info` en labserv001.
- [Risk] Credenciales en host con permisos laxos → Mitigation: dir `0700`, `config.yml`/`*.json` `0600`, nunca en imagen ni git.

## Migration Plan

1. Deploy: `mise run www:build && mise run www:push`, en `labserv001` preparar `./.cloudflare/` (`login/create/route dns` via `run --rm cloudflare`), luego `www:deploy` (`pull + up -d www www_cloudflare`).
2. Verify: hostname HTTPS 200, `docker inspect` confirma cero puertos host en `www`, `restart` preserva `whitelist-data`, request whitelist de prueba sobrevive.
3. Rollback: `compose up -d` sin el sidecar + restaurar `ports: 8080:4321` del override anterior; volumen y tunel intactos.

## Open Questions

- `Q1`: Hostname publico final + nombre del tunel (p. ej. `mc.<dominio>` / `mc_www`). No cambia tareas, solo valores de `route dns` y `config.yml`.
- `Q2`: Reactivar `security.checkOrigin: true + allowedDomains` en `astro.config.mjs` una vez haya dominio fijo (nota ya existente en el codigo). Deferrable al primer deploy con dominio.
