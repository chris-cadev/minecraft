# Proposal

## Why

The www stack builds locally and its tunnel ingress shape is already defined (`add-www-cloudflare-labserv001`), but `mc.chrislabs.net` is not live. What blocks activation is all operational: registry unreachable by name from `labserv001`, no fixed target directory there, hostname/tunnel name still placeholders, and provisioning documented as manual steps on the host. The operator has now fixed the decisions (hostname, registry via `/etc/hosts`, target dir, mise-driven provisioning from this repo), so this change closes the loop to a verified live site.

## What Changes

- Pin `HOSTNAME=mc.chrislabs.net` and `WWW_TUNNEL=mc_www` for the www tunnel (replacing `<HOSTNAME>`/`<TUNEL>` placeholders in docs and defaults).
- Fix the image delivery flow to `labserv001`: `registry` resolves to `192.168.100.67` (labserv002), plus `insecure-registries` + `docker login` on `labserv001`; verify `www:push` here → `pull` there.
- Set the deploy target to `~/services/net.chrislabs/mc/www` on `labserv001` (read as `~`-relative; the bare `/services/...` path does not exist on the host), mirroring the proven `~/services/net.chrislabs/www` layout; sync compose files there without credentials or secrets.
- Add a repo-driven `mise run www:tunnel-provision` task executed from here with effects over SSH on `labserv001`: reuse the existing account `cert.pem` from `~/services/net.chrislabs/www/.cloudflare/`, then `tunnel create` + `route dns` + write `config.yml` with ingress `mc.chrislabs.net -> http://www:4321`.
- Deploy with the existing `www:deploy` flow against the new target dir and verify end to end: HTTPS 200 on the public hostname, `www` with no host ports, `admin` loopback-only, `applier` unexposed, and a whitelist round-trip that survives `compose restart` (row removed afterwards).
- Update `www/README.md` provisioning docs with the decided values and the new task.

## Capabilities

### New Capabilities

- `www-deploy`: delivery and activation of the www stack on `labserv001` (registry flow, target directory layout, mise-driven remote tunnel provisioning, deploy and live verification).

### Modified Capabilities

(none — `www-site` content behavior is unchanged and the `www-cloudflare` ingress requirements from `add-www-cloudflare-labserv001` are unchanged; this change pins their values and adds the delivery path.)

## Impact

- Affected: `mise.toml` (new `www:tunnel-provision` task, deploy target), `www/docker-compose.labserv001.yml` (tunnel/hostname defaults), `www/README.md` + `.env.example` (decided values, no secrets), `openspec/specs/www-deploy/` (new).
- Host-only, never committed: `~/services/net.chrislabs/mc/www/.cloudflare/` credentials + `config.yml`, production env (`SERVERS_JSON`, `ADMIN_*`, `APPLIER_TOKEN`, `UMAMI_*`, `DISCORD_*`, `STRIPE_*`), `labserv001` daemon/hosts edits.
- Systems: Cloudflare edge (new tunnel `mc_www` + DNS `mc.chrislabs.net`), `registry:5000` on labserv002, `labserv001` docker daemon.
- Out of scope: site content and admin/whitelist behavior, PaperMC servers and playit tunnels, DNS or content of any other `*.chrislabs.net` host.
