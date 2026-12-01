# Design

## Context

See proposal.md (Why). Current state observed: `www/docker-compose.yml` + `docker-compose.labserv001.yml` define the 3-image stack plus one-shot `cloudflare` and persistent `www_cloudflare` sharing `./.cloudflare:/home/nonroot/.cloudflared`; `mise.toml` has `www:build/push/config/deploy` with `www:deploy` assuming execution with `www/.cloudflare/` prepared. On `labserv001`: `registry` does not resolve (TCP to `192.168.100.67:5000` succeeds), no `insecure-registries` or docker login, no `~/services/net.chrislabs/mc/www` directory; the sibling `~/services/net.chrislabs/www` proves the target layout (compose + `.cloudflare/` with `<id>.json`, `cert.pem`, `config.yml`). `mc.chrislabs.net` is currently NXDOMAIN until `route dns` creates it.

## Goals / Non-Goals

**Goals:**

- Pin the decided public identity (`mc.chrislabs.net`, `mc_www`) and make registry → pull work from `labserv001`.
- Provision the tunnel from the repo host via one mise task with all effects on `labserv001` over SSH and no secrets in git.
- Reach a verified live state (HTTPS 200, port isolation, whitelist survival) in the new target directory.

**Non-Goals:**

- No site-content, admin-flow, or PaperMC/playit changes; no changes to other `*.chrislabs.net` hosts; no new monitoring or backup systems beyond the whitelist survival check.

## Decisions

- **Target dir `~/services/net.chrislabs/mc/www` (assumption, to confirm at review).** Rationale: mirrors the proven sibling layout and groups the `mc` subdomain under `net.chrislabs`; the bare `/services/...` path does not exist on the host. Alternative (new dir under `~/services/minecraft/www`) rejected: mixes PaperMC runtime with web delivery and diverges from the established pattern.
- **Reuse the existing account `cert.pem` from `~/services/net.chrislabs/www/.cloudflare/` for provisioning.** Rationale: same Cloudflare account on the same host, so `create`/`route dns` work non-interactively with no browser round-trip. Alternative (fresh `tunnel login` every time) kept only as a documented fallback when no reusable certificate exists.
- **Keep `registry:5000` as the image path and fix resolution on `labserv001` via `/etc/hosts` + `insecure-registries` + login.** Rationale: images are already built and pushed under that name; renaming the registry would force rebuild/retag. Alternative (`docker save/scp/load` or build on the host) kept as contingency if daemon edits are not permitted.
- **Provision from the repo host over SSH instead of manual on-host steps (per operator decision).** Rationale: single entry point (`mise run www:tunnel-provision`), repeatable and reviewable; all secrets stay on `labserv001`. Alternative (manual on-host provisioning per `www/README.md`) remains valid as a fallback procedure.
- **Keep the two-file compose structure and extend `www:deploy` to target the new directory.** Rationale: smallest delta on the already-reviewed `add-www-cloudflare-labserv001` shape; no new sidecar semantics.

## Risks / Trade-offs

- [Risk] Copying `cert.pem` across directories on the same host widens access to account credentials → Mitigation: copy server-side only (`cp`, never `scp` to the repo host), keep `0700/0600` permissions, never print file contents in task output.
- [Risk] Tunnel name `mc_www` may already exist under the account → Mitigation: provision task checks `tunnel list`/`tunnel info` first and reuses the existing tunnel instead of failing on duplicate create.
- [Risk] DNS propagation delay after `route dns` makes the first HTTPS check flaky → Mitigation: verify with `tunnel info` + retry loop on HTTPS 200 before declaring success.
- [Risk] Plain-HTTP registry + `insecure-registries` is weaker than TLS → Mitigation: confined to the lab LAN (`192.168.100.0/24`); no secrets other than the registry login, which lives in docker config, not in the repo.
- [Risk] Production env (`SERVERS_JSON`, `ADMIN_*`, `APPLIER_TOKEN`, analytics, Discord, Stripe) missing on first deploy → Mitigation: deploy task fails fast naming the missing variable (same pattern as `server/scripts/common.sh require_var`); no defaults that fake a live config.

## Migration Plan

1. Apply `labserv001` host prerequisites (hosts entry, daemon `insecure-registries`, `docker login`, daemon reload).
2. Create target dir, sync compose files, run `www:tunnel-provision` (creates tunnel + DNS + `config.yml`).
3. Run `www:push` (repo host), then deploy flow against the target dir (`pull` + `up -d www www_cloudflare`).
4. Verify: `tunnel info`, HTTPS 200 on `mc.chrislabs.net`, `docker inspect` port isolation, whitelist round-trip across restart with cleanup.
5. Update `www/README.md` placeholders to the decided values.
6. Rollback: `docker compose down` in the target dir (site stops, tunnel stops); DNS route and tunnel can remain for a retry, or `tunnel delete` + route removal for a full revert. No data migration involved; the SQLite volume survives `down` unless explicitly removed.
