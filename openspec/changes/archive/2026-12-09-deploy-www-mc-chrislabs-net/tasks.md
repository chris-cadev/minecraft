# Tasks

## 1. Registry delivery to labserv001

- [x] 1.1 Add `registry` name resolution on labserv001 and verify with `getent hosts registry` plus TCP reachability to port 5000.
- [x] 1.2 Configure `insecure-registries: ["registry:5000"]` and `docker login registry:5000` on labserv001 and verify with a `docker pull` of a pinned `mc-*` image at the decided tag.
- [x] 1.3 Run `mise run www:push` from the repo host and verify all three images (`mc-www`, `mc-admin`, `mc-applier`) are pullable on labserv001 at the same tag.

## 2. Target directory and production env

- [x] 2.1 Create `~/services/net.chrislabs/mc/www` on labserv001, sync both compose files there (no `.cloudflare/`, no secrets), and verify directory listing plus `docker compose config` renders the registry images and the shared `.cloudflare` bind.
- [x] 2.2 Prepare the host-side production env for the target dir (`SERVERS_JSON`, `ADMIN_*`, `APPLIER_TOKEN`, plus optional `UMAMI_*`, `DISCORD_*`, `STRIPE_*`) and verify the deploy fails fast naming any missing required variable before pulling.

## 3. Mise-driven tunnel provisioning

- [x] 3.1 Implement `mise run www:tunnel-provision` (SSH-orchestrated: reuse account `cert.pem` server-side, `tunnel create mc_www` or reuse, `route dns mc.chrislabs.net`, write `config.yml` with `0600` and catch-all 404) and verify the task help/dry-run shows every remote step without printing secrets.
- [x] 3.2 Run the provision task for the first tunnel and verify with `tunnel info mc_www`, DNS resolution of `mc.chrislabs.net`, and redacted `config.yml` ingress pointing at `http://www:4321`; rerun to verify idempotency.

## 4. Deploy and live verification

- [x] 4.1 Deploy with pull plus `up -d www www_cloudflare` against the target dir and verify `https://mc.chrislabs.net` returns 200, `www` publishes no host ports, `admin` is loopback-only, and `applier` publishes nothing.
- [x] 4.2 Submit a test whitelist request, restart the stack, verify the row survives, then delete the test row and verify no test data remains.
- [x] 4.3 Replace `<HOSTNAME>`/`<TUNEL>` placeholders in `www/README.md` (and defaults where applicable) with `mc.chrislabs.net`/`mc_www` plus the new task, and verify every documented command matches the compose service names and paths by running them as written.
