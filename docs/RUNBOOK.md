# Runbook: labserv001 PaperMC

## Autostart on reboot (best-effort, tmux-based)

tmux does not survive a reboot. Add a cron `@reboot` entry on labserv001 so the
server (and tunnel) come back up:

```sh
ssh -p "$LABSERV_PORT" "$LABSERV_USER@$LABSERV_HOST" "crontab -l 2>/dev/null; echo --add-below--"
# Then on labserv001 (`crontab -e`), with REMOTE_DIR=/home/chris/services/minecraft.
# NOTE: cron has a minimal PATH and never loads mise shims — export them first
# or the Java check will fail exactly like a bare-ssh preflight would:
@reboot sleep 30 && export PATH="$HOME/.local/share/mise/shims:$HOME/.local/bin:/usr/local/bin:/usr/bin:/bin" && REMOTE_DIR=/home/chris/services/minecraft MC_VERSION=<ver> PAPER_BUILD=latest EULA=true /home/chris/services/minecraft/scripts/run.sh start >> /home/chris/services/minecraft/logs/autostart.log 2>&1
@reboot sleep 60 && export PATH="$HOME/.local/share/mise/shims:$HOME/.local/bin:/usr/local/bin:/usr/bin:/bin" && /home/chris/services/minecraft/scripts/tunnel.sh start >> /home/chris/services/minecraft/logs/tunnel-autostart.log 2>&1
```

Verify after the next reboot: `mise run status` and `mise run tunnel:status`.
systemd units are a possible future path; tmux is the current choice.

## Whitelist without restart

```sh
mise run whitelist:add <player>       # exact Java username, or Xbox Gamertag for Bedrock (Bedrock uses fwhitelist)
mise run whitelist:add --bedrock <player>  # same, but forced: use when a Bedrock Gamertag looks like a Java name (e.g. "Steve123")
mise run whitelist:remove <player>    # remove from whitelist + kick when online (both Java and Bedrock)
mise run whitelist:list               # what Paper enforces right now (vanilla + Bedrock entries)
mise run whitelist:reload             # re-read whitelist.json from disk (hot)
mise run whitelist:on                 # enforce it (kicks non-whitelisted on next login)
mise run creative:whitelist:add <player>   # same surface for creative
```

Rules:

- Player names must match exactly (case-sensitive Java usernames; exact Gamertag incl. spaces for Bedrock via Floodgate). Typos whitelist the wrong name — `list` echoes the result, check it.
- `remove` also kicks the online session and strips op (operators bypass the whitelist and could re-add themselves). If a removed player can still rejoin, enforcement is off: run `mise run whitelist:on` (fresh `start`/`restart` pins `white-list=true` in `server.properties`, so a reboot never silently opens the server).
- "Edité el archivo y no se aplica" → Paper only re-reads its remote `whitelist.json` on `reload`: run `mise run whitelist:reload` (or `creative:whitelist:reload`). No restart needed, ever. There is no repo-local whitelist file to edit.
- Bulk adds: there is no sync step — loop `mise run whitelist:add <name>` per player (or `creative:whitelist:add`). Slow but single source of truth.
- CLI is game-only, it never touches www `requests`: `add`/`remove` apply in Paper only and `/admin` will not reflect them. CLI revoke → close the row manually in `/admin` (reject, or reopen) if the panel must show the revoke. Approvals that must be recorded go through `/admin` (applier), not the CLI.


## Login passwords (AuthMe, fase 1)

Primer ingreso de cada jugador: `/register <password> <password>`. Siguientes: `/login <password>`. Hasta autenticarse no hay movimiento, daño, chat ni comandos (salvo `/login` `/register`).

```sh
# Reset desde consola (sin SMTP configurado, el email no funciona):
# survival: tmux send-keys -t minecraft "authme changepassword <nick> <nueva>" C-m
# creative: tmux send-keys -t minecraft-creative "authme changepassword <nick> <nueva>" C-m
# Borrar cuenta (el jugador se vuelve a registrar):
#   tmux send-keys -t minecraft "authme unregister <nick>" C-m
```

Reglas:

- BCRYPT + timeout 60s + `ForceSingleSession` (el online no es pateado). Mensajes en español.
- Sesiones y tempban por IP desactivados a propósito: sin IP real detrás de playit bloquearían a todos. `maxRegPerIp: 0` por el mismo motivo.
- `ProtectInventoryBeforeLogIn` activo vía PacketEvents 2.14.0 (pineado en `deploy.sh`, sin config).

## Known limitation: sin IP real (fase 2, no prioritaria)

Todo llega como loopback vía playit; AuthMe no distingue IPs. Java podría recuperar IP real con PROXY v2 (dashboard playit + `proxies.proxy-protocol: true` en `paper-global.yml`), pero Bedrock NetherNet queda en `None` sin IP real de todos modos. Solo compensa si el re-tecleo de password se vuelve pesado (sesiones cómodas + tempban IP solo Java). Ver `openspec/changes/add-login-auth/design.md`.

## Gameplay plugins (add-gameplay-plugins)

Five gameplay plugins on **survival only**, pinned in `.env` and fetched by
`deploy.sh` from Modrinth into `server/plugins/` (each with a `.jar.version`
marker; jars are gitignored):

| Pin (`.env`) | Plugin | Provides |
|---|---|---|
| `LUCKPERMS_VERSION` | LuckPerms | permissions (sole provider) |
| `SIMPLETP_VERSION` | SimpleTP | unlimited homes + `/tpa` |
| `BLOCKPROT_VERSION` | BlockProt Reloaded | chest/door GUI locks + friends |
| `SIMPLETRADING_VERSION` | SimpleTrading | `/trade` GUI (both sides confirm) |
| `WAYPOINTS_VERSION` | Server Waypoint | shared waypoints + in-game indicators |
| `VEINMINER_VERSION` | All-in-One VeinMiner & TreeFeller | Shift+hold ore-vein mining + shovel clearing (tree mode off) |
| `TIMBERELLA_VERSION` | Timberella | sneak+axe tree felling + auto-replant of the felled species |

```sh
bash server/scripts/deploy.sh --fetch-only   # resolve + download jars locally, no sync
GAMEPLAY_PLUGINS=false bash server/scripts/deploy.sh --fetch-only   # skip gameplay fetch (creative)
mise run deploy                              # full deploy: fetch + sync to survival
```

- Pins accept `latest`, but exact versions are frozen for reproducibility.
- `GAMEPLAY_PLUGINS=false` is set inline by every `creative:*` task: the fetch
  is skipped and the five jars are excluded from rsync, so creative never
  receives them (spec `plugin-curation / Survival-only delivery`).
- Waypoints: the primary pick (`waypoints`) has no 26.3 build, so the pinned
  slug is `server_waypoint` (design D5 of the change).

Sleep rule (20% asleep skips the night, survival only, no plugin):

```sh
mise run sleep:apply     # set + verify gamerule players_sleeping_percentage=20 (idempotent)
```

- MC 26.x renamed gamerules to snake_case — `playersSleepingPercentage` (the
  pre-26.x name) no longer parses on the console.
- The world stores the gamerule, so it survives restarts and redeploys; re-run
  `sleep:apply` after restoring a world from an older backup.
- Rollback to vanilla: `gamerule players_sleeping_percentage 100` on the
  survival console (no creative variant of this task exists on purpose).

Rollback (remove the gameplay set; rsync never deletes, so the remote must be
cleaned explicitly):

```sh
# Local jars + markers (globs must match the seven installed jars):
rm -f server/plugins/{luckperms,simpletp,blockprot-reloaded,simpletrading,server_waypoint,all-in-one-veinminer,timberella}.jar*
# Remote survival jars (same names), then restart:
ssh -p "$LABSERV_PORT" "$LABSERV_USER@$LABSERV_HOST" "cd '$REMOTE_DIR/plugins' && rm -f luckperms.jar* simpletp.jar* blockprot-reloaded.jar* simpletrading.jar* server_waypoint.jar* all-in-one-veinminer.jar* timberella.jar*"
# Finally revert the pins + fetch block (git revert) and: mise run deploy && mise run restart
```

## World backups (Backuper, both instances)

Hourly local backups via the Backuper plugin (Modrinth `backuper`, pinned by
`BACKUPER_VERSION`, core plugin so creative also receives it):

- Every 60 min, zip in `plugins/Backuper/Backups`, keep latest **24** per
  instance. `skipDuplicateBackup: true` → cycles with no player/world changes
  produce no zip and evict nothing.
- Contents: `world/` (all three dimensions live inside it on 26.x) plus
  **state only**: `whitelist.json`, AuthMe `authme.db`, LuckPerms H2,
  BlockProt `blocks.yml` + `data/`, ServerWaypoint `waypoints/`, SimpleTP
  `homes.mv.db`. No jars, no configs, no logs. Config is versioned at
  `server/plugins/Backuper/config.yml` (source of truth, deployed by
  `mise run deploy` / `creative:deploy`).

```sh
# Manual backup (forces a zip even with no changes; auto cycles skip instead):
ssh -p "$LABSERV_PORT" "$LABSERV_USER@$LABSERV_HOST" "tmux send-keys -t 'minecraft' 'backuper backup local' C-m"
ssh -p "$LABSERV_PORT" "$LABSERV_USER@$LABSERV_HOST" "tmux send-keys -t 'minecraft-creative' 'backuper backup local' C-m"
# List zips:
ssh -p "$LABSERV_PORT" "$LABSERV_USER@$LABSERV_HOST" "ls -la /home/chris/services/minecraft/plugins/Backuper/Backups/"
```

Restore (manual, per instance — example survival; creative uses
`/home/chris/services/minecraft-creative` + session `minecraft-creative`):

```sh
mise run stop   # or creative:stop
# On labserv001: unzip the chosen backup into a staging dir, then copy back.
# NOTE: state files are stored FLAT (basename only). Mapping:
#   whitelist.json            -> ./whitelist.json
#   authme.db                 -> plugins/AuthMe/authme.db
#   luckperms-h2-v2.mv.db     -> plugins/LuckPerms/luckperms-h2-v2.mv.db
#   blocks.yml                -> plugins/BlockProtReloaded/blocks.yml
#   data/                     -> plugins/BlockProtReloaded/data/
#   waypoints/                -> plugins/ServerWaypoint/waypoints/
#   homes.mv.db               -> plugins/SimpleTP/homes.mv.db
#   world/                    -> ./world/ (replace whole dir)
ssh -p "$LABSERV_PORT" "$LABSERV_USER@$LABSERV_HOST" "cd /home/chris/services/minecraft/plugins/Backuper/Backups && unzip -l '<name>.zip'"
mise run start  # then sleep:apply (gamerule lives in the world, see above)
```

Notes:

- Creative logs five harmless `addDirectoryToBackup ... does not exist!` WARNs
  per backup (LuckPerms/BlockProt/waypoints/SimpleTP are survival-only); the
  zip still contains its world + whitelist + AuthMe.
- Every `deploy` re-pushes the versioned `config.yml`, resetting Backuper's
  `lastBackup`/`lastChange` → the next cycle after a deploy backs up
  unconditionally once. Harmless.
- `backuper backup local` from the console always forces; the hourly
  scheduler is what skips on no-change.

## Common failures

| Symptom | Cause → fix |
|---|---|
| `error: LABSERV_HOST is not set` | `.env` missing/empty → `cp .env.example .env`, fill host |
| `error: unknown MC_VERSION 'X'` | Typo or retired line → check https://fill.papermc.io, set `MC_VERSION` (e.g. `26.3`), redeploy |
| `error: Java 25+ is required ...` | Old JRE for a 26.x server → `sudo apt install openjdk-25-jre-headless` (21 suffices for 1.21.x) |
| `error: Mojang EULA not accepted` | First run gate → set `EULA=true` in `.env`, `mise run deploy`, `mise run start` |
| `ssh: ... Permission denied (publickey)` | Key auth broken → `ssh-copy-id -p $LABSERV_PORT $LABSERV_USER@$LABSERV_HOST`; check `SSH_KEY` |
| `tmux session '...' already running; use restart` | Name clash or stale session → `mise run restart`, or attach to inspect |
| `graceful stop timed out` | Server hung on save → session killed; check `logs/` for world-save errors |
| Players: `Outdated client/server` | Not a tunnel fault → align `MC_VERSION` with player clients, `mise run deploy` |
| Players time out, server local OK | Tunnel down → `mise run tunnel:status`, `mise run tunnel:start`; see `docs/tunnels/how-to.md` |

Each command above is runnable as written (with `.env` loaded).

## Secret-leak check

Tunnel credentials must never be committed. Verify:

```sh
git grep -nE 'GEYSER_NXS_TOKEN[A-Z_]*=.+|TUNNEL_SECRET=.+' -- . ':!.env.example' || true   # expect: no committed values
git status --short .env                                    # expect: ignored (no output)
grep -rn "secret" server/scripts/ | grep -v "SECRET" || true  # scripts never embed values
```

If a secret leaked: rotate it in the provider dashboard, update `.env`,
`mise run tunnel:start`, and purge shell history / tmux scrollback.
