# Proposal

## Why

The Minecraft guide site builds and runs via compose + `registry:5000`, but its public ingress on `labserv001` is still a plain `8080:4321` host port. We need the same Cloudflare-tunnel ingress pattern already proven in `~/projects/net.chrislabs/www` so the site is served over a stable hostname with zero public host ports.

## What Changes

- Add a one-shot `cloudflare` compose service (image `cloudflare/cloudflared`) for tunnel provisioning (`login / create / route dns`) via `docker compose run --rm`.
- Add a long-running `www_cloudflare` compose service (`tunnel run <TUNEL>`) sharing the exact same bind mount `./.cloudflare:/home/nonroot/.cloudflared` as `cloudflare`.
- Attach `www` + `www_cloudflare` to a common compose network so the tunnel ingress targets `http://www:4321` (SSR, not nginx `:80`).
- Switch `www` on `labserv001` from published `8080:4321` to internal `expose: 4321` + healthcheck; `admin` stays on loopback, `applier` stays unexposed.
- Add `mise run www:deploy` wrapping pull + up of `www` + `www_cloudflare` on `labserv001`, plus provisioning docs.
- Gitignore/dockerignore `./.cloudflare/` so tunnel credentials never bake into `mc-www` images.

## Capabilities

### New Capabilities

- `www-cloudflare`: public web ingress on labserv001 exclusively via a Cloudflare tunnel sidecar (provision + run sharing one credentials bind), with no public host ports for the site.

### Modified Capabilities

(none — `www-site` content behavior and the pending `www-ops` delivery deltas are unchanged; this change only adds tunnel ingress)

## Impact

- Affected: `www/docker-compose.yml`, `www/docker-compose.labserv001.yml`, `mise.toml`, `.gitignore`, `www/.dockerignore`, `www/README.md`.
- Host-only (never committed): `www/.cloudflare/` credentials + `config.yml` ingress on `labserv001`.
- Systems: Cloudflare edge (new hostname + tunnel), `labserv001` docker daemon, `registry:5000` flow unchanged.
