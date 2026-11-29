# Tasks

## 1. Compose sidecars compartiendo el mismo bind

- [x] 1.1 Añadir `cloudflare` (one-shot, sin command) y `www_cloudflare` (persistente, `tunnel run <TUNEL>`, misma imagen `cloudflare/cloudflared:2026.10.7`, mismo bind `./.cloudflare:/home/nonroot/.cloudflared`) al override `www/docker-compose.labserv001.yml` con red común nueva y `www` adjuntado a esa red, y verificar con `docker compose -f www/docker-compose.yml -f www/docker-compose.labserv001.yml config` que ambos servicios resuelven el mismo bind y `www_cloudflare` resuelve `www` por nombre.
- [x] 1.2 Cambiar `www` en el override de `ports: 8080:4321` a `expose: 4321` con healthcheck SSR compatible con `node:22-alpine` (sin asumir `wget`), y verificar que `www` pasa a `healthy` en `docker ps` / `docker inspect`.
- [x] 1.3 Añadir `www/.cloudflare/` a `.gitignore` raíz y `.cloudflare` a `www/.dockerignore`, y verificar con `git status --ignored` que credenciales de ejemplo no se listan para commit y con `docker build` que el contexto excluye `.cloudflare`.

## 2. Mise deploy + docs de provisioning

- [x] 2.1 Añadir tarea `mise run www:deploy` (pull + `up -d www www_cloudflare` con ambos compose files, sin `--build`) y verificar con `mise run www:config` / dry-run que renderiza el stack con `www_cloudflare` incluido y falla nombrando credenciales ausentes cuando `./.cloudflare/` no existe.
- [x] 2.2 Documentar en `www/README.md` el flujo `run --rm cloudflare tunnel login/create/route dns` + ejemplo `config.yml` con `ingress: <HOSTNAME> -> http://www:4321` (placeholders `<TUNEL>`/`<HOSTNAME>` hasta decidir Q1) y verificar que cada comando documentado existe tal cual en el compose (nombres de servicio y paths idénticos).

## 3. Despliegue en labserv001 + verificación punta a punta

- [ ] 3.1 Provisionar el túnel en `labserv001` (login, create, route dns del hostname decidido, `config.yml` con `tunnel`, `credentials-file` y `ingress` a `http://www:4321`) y verificar con `cloudflared tunnel info` / log del sidecar que el túnel conecta y la ruta DNS existe.
- [ ] 3.2 Desplegar con `www:deploy`, comprobar HTTPS 200 en el hostname público, `docker inspect` sin puertos host en `www`, `admin` solo loopback y `applier` sin publicar, enviar una whitelist de prueba que sobrevive a `compose restart` y luego borrar la fila de prueba.
