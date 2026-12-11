# Design

## Context

See proposal.md (Why). Current state: `www/` is empty; the repo deploys PaperMC to `labserv001` via `mise` + SSH + tmux (`server/scripts/`), with player addresses shared ad-hoc (`docs/PLAYER_ACCESS.md`, `mise run tunnel:status`). The new website is an independent stack: Astro + SQLite, built via `docker compose` in `www/`, published to `registry:5000` via `mise`, and run on `labserv001`. No changes to the PaperMC deploy path. Key constraints from user answers: registry is literally `registry:5000`; server list is env-driven; hosting is plain docker compose with a SQLite volume; whitelist is store-then-manual-review with a panel separated from `www`.

## Goals / Non-Goals

**Goals:**
- Spanish public site (download + connect guides, rules, multi-server list) with zero-login reads.
- Whitelist intake persisted in SQLite with full reviewer context (IP, region, origin, names, email, phone).
- Separate admin surface for approve/reject with auth, sharing the same SQLite data.
- One-command build/push/run loop reproducible from `www/` + `mise`.

**Non-Goals:**
- No automatic RCON/API writes to PaperMC whitelist (manual step stays).
- No reverse-proxy/TLS/domain design (plain compose ports; proxy can be added later).
- No player auth/accounts, no Bedrock-specific guides beyond a note, no analytics.

## Decisions

1. **Astro with SSR (`@astrojs/node`) for both surfaces.**
   Rationale: content pages could be static, but server list (env-driven at runtime), form POST handling, and admin review need request-time rendering + API routes. Alternatives considered: pure SSG + external API (more moving parts); Next.js (heavier than needed; team asked for Astro).

2. **Three compose services, three images: `www` (public) + `admin` (moderation panel) + `applier` (host RCON bridge).**
   Rationale: honors "panel separated from www" as independently deployable units with separate quarkus-like concerns: `www` and `admin` share the Astro codebase and the SQLite volume (`whitelist-data` at `/data/whitelist.db`), but `www` runs with `PUBLIC_ONLY=1` so every `/admin*` route returns 404 (reveals nothing, not even an auth challenge); `admin` runs the same code without the gate on an internal-only port behind HTTP Basic Auth. `applier` is a separate `python:alpine` image running `server/scripts/applier.py` (stdlib only), reached by `admin` at `http://applier:18080`. Alternative considered: single app + single image — rejected, operator explicitly wants three independently buildable/pushable images.

3. **Single SQLite file in WAL mode, `better-sqlite3` (sync) behind a tiny data-access module.**
   Rationale: zero external DB, survives restarts via volume, sufficient for low-volume form intake; WAL reduces writer/reader contention between the two containers. Alternative considered: Postgres (adds a third service + backups for no benefit at this scale).

4. **Server list from `SERVERS_JSON` env parsed at request time.**
   Rationale: satisfies env-driven requirement — editing `docker-compose` env + `compose up -d` updates the list with no rebuild. Format: JSON array of `{name, host, port, version, description}`. Invalid JSON → empty-state message + container log error (never 500 the page). Alternative considered: bake list at build time (fails the requirement).

5. **Admin auth = HTTP Basic Auth via env (`ADMIN_USER` / `ADMIN_PASSWORD_HASH` or secret), admin port bound to localhost/internal only.**
   Rationale: minimal, no user table needed; compose on labserv001 exposes only `www` publicly. Alternative considered: full session login — overkill for 1–2 moderators.

6. **Images: `www/Dockerfile` (Astro standalone, built twice for `mc-www` + `mc-admin` tags — same artifact, independently deployable), `server/scripts/Dockerfile` (`python:alpine` + `applier.py`), composed via `www/docker-compose.yml` + `www/docker-compose.labserv001.yml` override.**
   Rationale: local dev and labserv001 share the build; labserv override pins `image: registry:5000/mc-www:latest` (+ `mc-admin`, `mc-applier`) + volume + ports. `mise` tasks (`www:build`, `www:push`) wrap `docker compose build`, `docker push registry:5000/...`, and SSH/compose pull-up on labserv001, mirroring existing `server/scripts/` env-driven style. Registry/image/tag configurable (`WWW_REGISTRY` default `registry:5000`). Applier binds `APPLIER_HOST` (new env, default `127.0.0.1`; compose sets `0.0.0.0`) and reaches PaperMC RCON via `RCON_HOST` (compose sets `host.docker.internal` + `host-gateway` mapping; passwords stay in a host-mounted `rcon.env`, never baked in).

## Risks / Trade-offs

- [Risk] Two containers sharing one SQLite file → lock contention/corruption on concurrent writes → Mitigation: WAL mode, single-writer discipline (`www` inserts only), retries on SQLITE_BUSY, documented backup (`sqlite3 .backup`).
- [Risk] PII (email/phone/IP) in a plain SQLite file on labserv001 → Mitigation: volume permissions `0700`, admin behind Basic Auth + non-public port, note in docs that backups contain PII.
- [Risk] `SERVERS_JSON` misconfiguration blanks the list → Mitigation: fail-open with Spanish empty state + startup validation log.
- [Risk] `registry:5000` plain-HTTP registry friction from daemon config → Mitigation: document `insecure-registry` setup for `registry:5000` on build host and labserv001.
- [Risk] Containerized applier must reach PaperMC RCON on the host loopback → Mitigation: `RCON_HOST=host.docker.internal` via `extra_hosts: host-gateway`; RCON passwords via host-mounted file; `APPLIER_HOST=0.0.0.0` only inside the container network (admin reaches it as `http://applier:18080`, never exposed publicly).

## Migration Plan

Fresh stack, no migration. Rollout: `mise run www:build && mise run www:push`, then on `labserv001` compose pull + up with env (`SERVERS_JSON`, admin creds, `APPLIER_TOKEN`, RCON passwords file). Rollback: re-tag previous images in `registry:5000` and `compose up -d`; SQLite volume is never deleted on redeploy.

## Open Questions

- None blocking. Deferrable: exact initial server entries for `SERVERS_JSON`, public `www` port number on labserv001, and image tag policy (`latest` vs dated tags) — defaults proposed in tasks, adjustable at deploy time.
