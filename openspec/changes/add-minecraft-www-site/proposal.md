# Proposal

## Why

Players have no central place in Spanish explaining how to download Minecraft (Java), how to connect to our servers, and how to request whitelist access. Server addresses and whitelist handling are currently manual/ad-hoc (docs + `tunnel:status`), which does not scale once multiple Minecraft servers are online.

## What Changes

- Create an Astro website in `www/` with all content in Spanish: how to download Minecraft, how to connect to the server, server rules / basic info, and a server list.
- Server list is aware of multiple servers and is env-driven (configured on labserv001 via `docker-compose`, not hardcoded in code).
- Public whitelist request form (Minecraft username, names, email, phone, region/origin, etc.) that persists to SQLite.
- Separate admin/moderator panel (separate from public `www`) that reads the SQLite requests so staff can review IP/region/origin/names/email/phone and confirm (approve/reject) whitelist additions. No automatic write to the Minecraft server whitelist — manual step by the admin.
- Containerize the website: `Dockerfile` + `docker-compose` to build the image in `www/`.
- Add `mise` tasks to build and push the image to `registry:5000`, and document/run it on `labserv001` via compose with a persistent SQLite volume.

## Capabilities

### New Capabilities

- `www-site`: Public Astro site in Spanish (download guide, connect guide, server list env-driven, basic info pages).
- `www-whitelist`: Whitelist request flow — public form validation + SQLite persistence, plus separate admin review panel (list/review/approve/reject requests with requester metadata).
- `www-ops`: Container and delivery pipeline — docker compose build, mise push to `registry:5000`, run on `labserv001` with persistent storage.

### Modified Capabilities

- None.

## Impact

- New code under `www/` (Astro + SQLite + Dockerfile + docker-compose). No changes to existing `server/` PaperMC deploy scripts.
- New `mise` tasks for `www` image build/push; `.env.example` gains `www` registry/compose variables.
- New runtime on `labserv001`: website container(s) with a SQLite volume — backup consideration for that volume.
- New operational docs for players (site replaces ad-hoc `PLAYER_ACCESS.md` sharing) and for admins (review workflow).
