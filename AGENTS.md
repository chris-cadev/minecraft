# AGENTS.md — Minecraft on labserv001

> Repo-wide context for agents. Source of truth is the code + `docs/`; this file is only a map.
> Player-facing text is Spanish (Tijuana casual). Agent-to-agent docs are English.

## What this repo is

Env-driven PaperMC deployment + companion website + YouTube channel kit, all operated from this machine with `mise` over SSH.

- **Dev machine (this repo):** payload, configs, scripts, site source. Nothing runs here except `www` in dev (`npm run dev`) and one-shot tools.
- **labserv001 (the server):** everything live. Game + web stack, supervised by `tmux`, reached over SSH with key auth.

```
+----------------------------+  ssh + mise   +----------------------+
| THIS REPO (dev)            | ------------> | LABSERV001 (live)    |
| server/  www/  channel/    |  rsync + tmux | game + web + tunnels |
+----------------------------+               +----------------------+
```

## Host layout (labserv001)

| Path | What |
|---|---|
| `/home/chris/services/minecraft` | Survival instance (principal world) |
| `/home/chris/services/minecraft-creative` | Creative instance (flat world) |
| `~/services/net.chrislabs/mc/www` | Web stack (compose target) |
| `$REMOTE_DIR/.applier/` | RCON applier (`token`, `rcon.env` 0600, `applier.log`) |

SSH needs `LABSERV_HOST` (+ `LABSERV_PORT` default 22, `LABSERV_USER` default `chris`). Non-interactive SSH never loads mise shims, so preflight/scripts export `PATH="$HOME/.local/share/mise/shims:$HOME/.local/bin:$PATH"` for Java/tmux.

## The two game worlds

Same scripts, different env. Every `creative:*` task is the survival task with inline overrides (`REMOTE_DIR`, `TMUX_SESSION`, ports).

| | Survival (principal) | Creative (flat) |
|---|---|---|
| Dir | `/home/chris/services/minecraft` | `/home/chris/services/minecraft-creative` |
| tmux | `minecraft` | `minecraft-creative` |
| Java / Bedrock | Default ports, public address comes from the tunnel (see `tunnel:status`, never hardcode) | Separate ports, own tunnel token (`GEYSER_NXS_TOKEN_CREATIVE`) |
| RCON | Loopback-only for the applier (see `server/scripts/rcon.map`, never expose) | Loopback-only, separate instance entry in `rcon.map` |
| Gamemode | survival | creative, `LEVEL_TYPE=minecraft:flat`, 1–2G RAM |
| Plugins | full set (see below) | core only (`GAMEPLAY_PLUGINS=false` strips gameplay jars) |

Both: PaperMC + Geyser/Floodgate (Bedrock via playit.gg NetherNet tunnel), `ONLINE_MODE=off` + AuthMe logins + SkinsRestorer, whitelist enforced, Backuper hourly. Deploy never wipes `world/`.

World spawn (survival): `0, 47, 0`, vanilla `spawn-protection=16`. SimpleTP target set via `/setnewspawn` on the plaza.

## Plugins (`server/plugins/`)

Jars are fetched by `deploy.sh` from Modrinth (pins in `.env`, exact versions frozen, `latest` supported) and gitignored with `.jar.version` markers. Config in `server/plugins/<Name>/` is versioned and is the source of truth.

**Core (both instances):** Geyser, Floodgate, AuthMe (+ PacketEvents dep), SkinsRestorer, Backuper.

**Survival-only gameplay:** LuckPerms (sole permissions provider), SimpleTP (homes/tpa/back/spawn — `/back` and `/spawn` reuse it, no separate jars), BlockProt Reloaded (locks), SimpleTrading (`/trade`), Server Waypoint (`server_waypoint` slug — primary `waypoints` pick has no 26.3 build), VeinMiner, Timberella, GravesX (death chests, cap 7 FIFO), BetterSort, WorldEdit + WorldGuard (`spawn` cuboid), BlueMap (overworld web map), CustomJoinMessages + `mx-event-chest` (MX events stack).

**Custom micro-plugin (`server/plugins-src/mx-event-chest/`):** `MxEventChest` — 1x-per-player event chest. Built locally, versioned via `MXEVENTCHEST_VERSION`. The chest at plaza `3, 47, 0` sells from config only.

**MX events calendar (`server/plugins/mx-events/calendar.tsv`):** date-driven kits (guadalupe, posada, anonuevo, reyes … muertos, revolucion). Host cron opens/closes LuckPerms grants `mxevent.<kit>`; `/reclamo` is native in `mx-event-chest`, the last window day is the repesca, and `mx-event.sh reconcile` repairs a missed transition. `server/scripts/mx-events-check.py` checks calendar/kits/windows/CJM/crontab drift. Nether/End excluded from map snapshots v1.

Key tunables: sleep `players_sleeping_percentage=20` (`mise run sleep:apply`, survival only); SimpleTP `back.cooldown 15`; BlueMap renders overworld ±5000 only.

## Web stack (`www/` — Astro SSR, `mc.chrislabs.net`)

Landing in Spanish explaining how to download Minecraft, join, and request whitelist. Reference mockup is frozen (do not edit); Astro components mirror it section by section (see `www/README.md` map table).

| Service | Image (`$WWW_REGISTRY/…`) | Role |
|---|---|---|
| `www` | `mc-www` | Public site, `PUBLIC_ONLY=1`, `/admin*` → 404 |
| `caddy` | `caddy:2-alpine` | Sole ingress: `/` → www, `/mapa/*` → host BlueMap (loopback via `host-gateway`, no host ports published) |
| `admin` | `mc-admin` | Internal panel on loopback only, Basic Auth, `APPLIER_URL` points at the internal applier service (compose-internal, not public) |
| `applier` | `mc-applier` (built from `server/scripts`) | Host-side RCON bridge on loopback only (stdlib-only client, token 64 hex) |
| `www_cloudflare` | `cloudflared` | Persistent tunnel `mc_www` → `mc.chrislabs.net` → internal `caddy` service |
| `snapshot-svc` | `mc-snapshot` | On-demand map screenshots → `mapa-archivo:/archivo/<fecha>/` (cron 03:30) |

DB: SQLite at `/data/whitelist.db` (WAL) on shared volume `whitelist-data` — tables `requests` (PII: contacto, IP — `0700`, never publish), `chat_messages`, `presencia_*`. Survives restarts/redeploys.

Features: whitelist form (`POST /api/whitelist` → 303 `/#confirmacion`), admin approve/reject + retry (`POST /api/admin/decide|retry`), Twitch live section + curated IRC chat + OBS overlay (`/overlay/chat?token=`), Stripe donate redirect (no card data on site), Umami pageviews + session replay (public pages only), presence traffic graphs (single writer in `www`, `PRESENCIA_*` env, `America/Tijuana` tz), BlueMap `/mapa/` + daily archive.

## YouTube channel (`channel/` — "Otro Server de Minecraft")

See `channel/AGENTS.md` for the full map. Summary: `brand/` (regenerable via `generate.py`, ≤15MB), `copy/` (paste-ready Studio texts), `checklists/` (setup + `YYYY-MM-DD_serie_titulo` naming), `scripts/` (Data API v3 backend) + `tui/` Ink app (`mise run channel:pick`), `videos` symlink → `/mnt/Persist/0_Projects/3_iTube/otro-server/` (raw/projects/exports, never committed), `.secrets/` host-only.

## Whitelist flow (end to end)

```
visitor --POST /api/whitelist--> www (row pending) --/admin approve--> applier --RCON--> Paper
   `mise run whitelist:add <player>` = game-only shortcut (Paper only, never touches www rows)
   Bedrock Gamertags go via Floodgate `fwhitelist`; `--bedrock` forces it for Java-looking names
```

CLI revoke also kicks + strips op. Dual decision (double Approve) is idempotent. `Servidor caído` = start instance + Retry; `Error` = read Nota column + applier log.

## Everyday commands

```sh
cp .env.example .env            # first run, then fill LABSERV_* + EULA=true
mise run provision               # remote dir + Java/tmux/rsync preflight
mise run deploy                  # world-safe sync + Paper pin + Geyser config
mise run start|stop|restart|status|logs
mise run whitelist:add <player>  # + remove|list|reload|on|off ; creative:whitelist:* twins
mise run op:add <player>         # + op:remove ; creative:op:* twins
mise run sleep:apply             # 20% night-skip (survival)
mise run rcon:config             # + creative:rcon-config, applier:start|status|smoke|stop
mise run tunnel:install|start|status   # playit.gg (default) / Portwarp fallback
mise run www:build|push|config|deploy  # site images -> $WWW_REGISTRY -> labserv001
mise run www:admin-tunnel         # loopback SSH forward to the internal admin panel
mise run channel:auth|pick       # YouTube OAuth once, then upload/manage TUI
```

## Rules for new tasks

- **Secrets:** `.env`, `www/.env`, `channel/.secrets/`, `~/.cloudflare/` are gitignored/host-only. Never commit or print values. Leak check: `git grep -nE 'GEYSER_NXS_TOKEN[A-Z_]*=.+|TUNNEL_SECRET=.+' -- . ':!.env.example'`.
- **Survival-only by default:** gameplay/map/event changes ride `GAMEPLAY_PLUGINS` pairs so jars never land on creative. Say so explicitly when both need it.
- **Ports are deliberately omitted:** public player addresses always come from the tunnel status (`tunnel:status`, Cloudflare dashboard), never from this file. Internal/loopback ports live in code (`.env`, `rcon.map`, compose files) — do not copy them into docs, issues, or chat. This avoids confusing LAN-only listeners with outside attackers.
- **World-safe:** `deploy` syncs payload but never deletes remote worlds/backups. Rollback of jars = explicit remote `rm` + restart (see `docs/RUNBOOK.md`).
- **OpenSpec:** this repo uses OpenSpec (`openspec/` root). Plan with `openspec new change` → proposal/design/specs/tasks; check `openspec list --json` and `openspec list --specs` before assuming coverage. Specs: `whitelist`, `whitelist-sqlite`, `www-site`, `www-whitelist`.
- **Docs:** `README.md` (first run), `docs/RUNBOOK.md` (ops bible: autostart, AuthMe resets, gameplay table, MX calendar, backups/restore, failures), `docs/PLAYER_ACCESS.md` + `docs/tunnels/` (player + tunnel guides), `www/README.md` (site deep dive), `channel/AGENTS.md` (channel ops).
- **Tone:** player-visible strings in Spanish, Tijuana casual, no AI filler. Agent docs in English.
