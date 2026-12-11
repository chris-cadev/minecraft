# Tasks

## 1. Astro public site (Spanish) + env-driven server list

- [x] 1.1 Scaffold Astro SSR app in `www/` (node adapter, Spanish `lang="es"`, base layout + home) and verify `npm run dev` renders the home page in Spanish.
- [x] 1.2 Add Spanish guide pages (descargar Minecraft Java, cómo conectarse, normas/info básica) with no-login access and verify each route returns 200 with core text visible with JS disabled.
- [x] 1.3 Implement `SERVERS_JSON` env-driven server list (name, host, port, version, description; empty-state message in Spanish; invalid JSON never 500s) and verify with 0, 1, and 2 servers configured via env.

## 2. Whitelist request form + SQLite

- [x] 2.1 Create SQLite schema + data-access module (requests table: minecraft username, names, email, phone, region/origin, client IP, submitted_at, status pending/approved/rejected, reviewer note; WAL mode; `/data/whitelist.db` path) and verify with a unit test that insert + status update round-trips.
- [x] 2.2 Build public Spanish whitelist form (validation: required fields + email format, preserve values + field-level errors on invalid, confirmation message on valid) and verify invalid submit stores nothing (400 + errors) while valid submit creates one `pending` row with IP + timestamp.
- [x] 2.3 Document the request fields + SQLite location/backup note in `www/README.md` and verify the documented env var and DB path match the implementation.

## 3. Separate admin review panel

- [x] 3.1 Scaffold separate `admin` compose service sharing the SQLite volume (same Astro codebase, own `mc-admin` image tag, internal-only port, HTTP Basic Auth via `ADMIN_USER`/`ADMIN_PASSWORD_HASH` env; `www` service runs with `PUBLIC_ONLY=1` so its `/admin*` routes 404 and reveal nothing) and verify unauthenticated `GET /admin/` on admin is 401, `GET /admin/` on www is 404, while valid creds on admin list pending requests.
- [x] 3.2 Implement request list + detail + approve/reject with optional note (full fields incl. IP/region/origin/names/email/phone shown; approving sets status + timestamp and removes from pending) and verify approve and reject flows update SQLite correctly end to end.
- [x] 3.3 Document the admin review workflow (URL, auth env, approve/reject steps, manual PaperMC whitelist step) in `www/README.md` and verify each documented step works as written against the running admin service.

## 4. Container, mise pipeline, labserv001 run

- [x] 4.1 Add `www/Dockerfile` (Astro standalone; built for both `mc-www` and `mc-admin` tags), `server/scripts/Dockerfile` (applier), `www/docker-compose.yml` and `labserv001` override (services `www` + `admin` + `applier`, named volume `whitelist-data` at `/data`, env for `SERVERS_JSON` + admin creds + `UMAMI_*` passthrough on `www`, `www` public port + `admin` internal port + unexposed `applier`, RCON via host-gateway) and verify `docker compose build` produces runnable images with no secrets baked in.
- [x] 4.2 Add mise tasks (`www:build`, `www:push` for all three images to `registry:5000` with `WWW_REGISTRY`/`WWW_IMAGE`/`WWW_TAG` defaults) plus `.env.example` entries and verify `mise run www:build` builds and `mise run www:push` pushes (or fails naming `registry:5000` when unreachable).
- [ ] 4.3 Add labserv001 run path (compose pull + up with required env, volume persistence across restart/redeploy) and verify by deploying: public site + admin respond, a test whitelist request survives `compose restart`, then remove the test row.
- [ ] 4.4 Integration check: from a clean checkout run build → push → labserv001 up, submit a whitelist request via public form, approve it in admin, confirm status change and no Minecraft-server write occurs, and confirm server list reflects `SERVERS_JSON`.
