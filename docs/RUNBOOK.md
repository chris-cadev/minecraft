# Runbook: labserv001 PaperMC

## Autostart on reboot (best-effort, tmux-based)

tmux does not survive a reboot. Add a cron `@reboot` entry on labserv001 so the
server (and tunnel) come back up:

```sh
ssh -p "$LABSERV_PORT" "$LABSERV_USER@$LABSERV_HOST" "crontab -l 2>/dev/null; echo --add-below--"
# Then on labserv001 (`crontab -e`), with REMOTE_DIR=/home/chris/services/minecraft.
# NOTE: cron has a minimal PATH and never loads mise shims — export them first
# or the Java check will fail exactly like a bare-ssh preflight would:
@reboot sleep 30 && export PATH="$HOME/.local/share/mise/shims:$HOME/.local/bin:/usr/local/bin:/usr/bin:/bin" && REMOTE_DIR=/home/chris/services/minecraft MC_VERSION=<ver> PAPER_BUILD=latest EULA=true SLEEP_PERCENTAGE=20 /home/chris/services/minecraft/scripts/run.sh start >> /home/chris/services/minecraft/logs/autostart.log 2>&1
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

Survival-only gameplay plugins, pinned in `.env` and fetched by
`deploy.sh` from Modrinth into `server/plugins/` (each with a `.jar.version`
marker; jars are gitignored):

| Pin (`.env`) | Plugin | Provides |
|---|---|---|
| `LUCKPERMS_VERSION` | LuckPerms | permissions (sole provider) |
| `SIMPLETP_VERSION` | SimpleTP | unlimited homes + `/tpa` + `/back` + `/spawn` |
| `BLOCKPROT_VERSION` | BlockProt Reloaded | chest/door GUI locks + friends |
| `SIMPLETRADING_VERSION` | SimpleTrading | `/trade` GUI (both sides confirm) |
| `WAYPOINTS_VERSION` | Server Waypoint | shared waypoints + in-game indicators |
| `VEINMINER_VERSION` | All-in-One VeinMiner & TreeFeller | Shift+hold ore-vein mining + shovel clearing (tree mode off) |
| `TIMBERELLA_VERSION` | Timberella | sneak+axe tree felling + auto-replant of the felled species |
| `GRAVESX_VERSION` | GravesX | death chests (cap 7 FIFO, XP levels, owner-only, coords) |
| `BETTERSORT_VERSION` | BetterSort | chest/inventory sort (double-click + wheel, `/sort`, lock-respect) |
| `DECENTHOLOGRAMS_VERSION` | DecentHolograms | floating text renderer for the death sky holo |
| `MXTRIBUTES_VERSION` | MxTributes (local micro) | vanilla death-message replacement: cause-based ES chat (no Title) + personal static sky holo per viewer (4 blocks ahead, 12s) + local cannon (`MASTER 1.0/0.5` world sound); `/mxtributes status`. Config changes need `rm plugins/MxTributes/config.yml` + restart (regenerates defaults) |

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
mise run live:apply --dry-run   # preview the six hot-apply steps (sends nothing)
mise run live:apply              # hot re-apply live state without restart (gamerule 20 + per-plugin reloads, verified)
mise run sleep:apply --dry-run   # preview the gamerule-only escape hatch (sends nothing)
mise run sleep:apply             # escape hatch: gamerule 20 only (delegates to live:apply --only gamerule)
```

- Every survival boot (`start`, `restart`, host `@reboot` — all flow through
  remote `run.sh`) polls for the server-ready marker and sets +
  query-verifies `players_sleeping_percentage=20` automatically; no manual
  step. The hook is loud but non-fatal (a failure warns and points at
  `live:apply`, never kills the server). Gated by `SLEEP_PERCENTAGE=20`
  (empty means skip; `creative:*` tasks export it empty so creative is never
  touched).
- `live:apply` is the hot path for config changes without restart: gamerule
  → `simpletp reload` → `graves reload` → `sort reload` → `cjm reload`
  → `whitelist reload`, each verified, aborting by name. Never sends Paper
  global `/reload`. `sleep:apply` stays as the gamerule-only escape hatch.
- MC 26.x renamed gamerules to snake_case — `playersSleepingPercentage` (the
  pre-26.x name) no longer parses on the console.
- The world stores the gamerule, so it survives restarts and redeploys; after
  restoring a world from an older backup the next boot re-applies 20
  automatically (or run `live:apply` on a running server).
- Rollback to vanilla: `gamerule players_sleeping_percentage 100` on the
  survival console (no creative variant of these tasks exists on purpose).
  Rolling back the code (revert scripts + `mise.toml`) leaves the gamerule at
  20 — harmless until changed manually.

Rollback (remove the gameplay set; rsync never deletes, so the remote must be
cleaned explicitly):

```sh
# Local jars + markers (globs must match the installed jars):
rm -f server/plugins/{luckperms,simpletp,blockprot-reloaded,simpletrading,server_waypoint,all-in-one-veinminer,timberella,gravesx,bettersort,decentholograms,mx-tributes}.jar*
# Remote survival jars (same names), then restart:
ssh -p "$LABSERV_PORT" "$LABSERV_USER@$LABSERV_HOST" "cd '$REMOTE_DIR/plugins' && rm -f luckperms.jar* simpletp.jar* blockprot-reloaded.jar* simpletrading.jar* server_waypoint.jar* all-in-one-veinminer.jar* timberella.jar* gravesx.jar* bettersort.jar* decentholograms.jar* mx-tributes.jar* && rm -rf DecentHolograms MxTributes"
# Revoke the LuckPerms grants (death-chest, back, sort; /spawn rides SimpleTP):
#   tmux send-keys -t minecraft "lp group default permission unset graves.place" C-m  # + graves.open/break/autoloot/experience/protection/teleport
#   tmux send-keys -t minecraft "lp group default permission unset simpletp.back" C-m  # + simpletp.back.death
#   tmux send-keys -t minecraft "lp group default permission unset bettersort.sort" C-m
# Finally revert the pins + fetch block (git revert) and: mise run deploy && mise run restart
```

Death/back/sort tuning (add-death-back-sort, survival only):

- SimpleTP `config.yml`: `commands.back.cooldown: 15` (warmup +
  `teleport.warmup.cancel-on-damage: true` is the combat guard; no dedicated
  combat-tag block), `back.save-death-location: true`, safe landing covers
  `back` via `teleport.safe.apply-to`. No jar — `/back` (`simpletp.back` +
  `simpletp.back.death`) and `/spawn` (`simpletp.spawn`, `fallback-to-world-spawn`)
  reuse SimpleTP 2.0.0. Apply with `simpletp reload` (no restart).
- GravesX `config/grave.yml`: `time: -1` (permanent), `max: 7`,
  `replace-oldest: true` (FIFO + `grave-oldest-replaced` warning), protection
  `enabled: true`, `time: -1`, `open.killer: false` (owner-only),
  `experience.store-in-grave: true`, `store: 1.0` (whole levels), placement
  `safe-location/void/lava-top/lava-smart: true`. Coords message
  (`grave.block`) + void/lava fallback included. Apply with `graves reload`.
- BetterSort `config.yml`: `double_click_empty_slot: true`,
  `middle_click: true`, `sneak_left_click: false` (Shift stays with
  VeinMiner/BlockProt/vanilla), `sort_on_open: false`,
  `bedrock.sort_on_open: true` (Bedrock open-chest path; `/sort` sorts the
  player's own inventory, gestures sort the open container). Known deviation:
  `/sort` with a chest open sorts the player's inventory, not the chest —
  see spec `inventory-sort`. Apply with `sort reload`.
- Spawn point (2026-12-05): world spawn is `0, 47, 0` (`setworldspawn 0 47 0`,
  plaza build), vanilla `spawn-protection=16` (33×33, full height — cannot be
  capped at y45 without a region plugin; decision: vanilla). Set SimpleTP
  target with `/setnewspawn` standing on the plaza. No `Spawn` waypoint
  exists yet (`ServerWaypoint/waypoints` is empty); when creating one, point
  it at the world spawn so `/spawn` and the waypoint cannot drift.

## Eventos mexicanos (`mx-event-chest`)

Calendario de fechas MX como datos (survival only): el micro-plugin
`MxEventChest` sirve el cofre per-player de la plaza, `/reclamo` remoto y
`/proxevento`; Custom Join Messages manda el aviso privado de entrada y
SimpleTP lleva `/spawn` a la plaza. El disparo por fecha lo hace el **cron del
host** (el scheduler TimerCommand se evaluó y se retiró: su `MONTHLY_DAY`
dispara cada mes, no sirve para fechas exactas).

Regla del pilón: el **cofre** de la plaza entrega el lote del kit **más** el
pilón; `/reclamo` entrega **solo el kit**.

| Pin (`.env`) | Plugin (Modrinth) | Para |
|---|---|---|
| `CUSTOMJOINMESSAGES_VERSION` | `custom-join-messages` | aviso privado al entrar, por permiso `mxevent.<kit>` |
| `MXEVENTCHEST_VERSION` | local (`plugins-src`) | cofre, `/reclamo`, `/proxevento`, estado de claims |

Fuentes de verdad (todo en repo, se sincroniza con `mise run deploy`):

- `server/plugins/MxEventChest/kits/<evento>-<año>.yml` — lote base por evento.
- `server/plugins/MxEventChest/bonus.yml` — pilón presencial de los grandes.
- `server/plugins/MxEventChest/windows.yml` — ventanas para `/proxevento` y reconciliación.
- `server/plugins/mx-events/calendar.tsv` — mensajes de apertura/recordatorio/repesca/cierre.
- `server/plugins/CustomJoinMessages/messages/chat.yml` — aviso privado por evento.
- `server/scripts/mx-event.sh` + `server/scripts/mx-event.crontab` — transiciones, repesca y reconciliación.
- `server/scripts/mx-events-check.py` — verificación de deriva antes de desplegar.

Ventanas (America/Tijuana, apertura 00:01 día 1, cierre 00:01 día siguiente):

| Kit | Ventana |
|---|---|
| `guadalupe-2026` | 12 dic 2026 (chica) |
| `posada-2026` | 16–26 dic 2026 (grande; 26 = repesca) |
| `anonuevo-2027` | 30 dic 2026 – 2 ene 2027 (grande) |
| `reyes-2027` | 5–7 ene 2027 (grande) |
| `constitucion-2027` | 2–5 feb 2027 (chica) |
| `amor-2027` | 13–15 feb 2027 (grande) |
| `bandera-2027` | 24 feb 2027 (chica) |
| `petrolera-2027` | 18 mar 2027 (chica) |
| `juarez-2027` | 21 mar 2027 (chica) |
| `semanasanta-2027` | 28 mar – 4 abr 2027 (chica, MOVIBLE: reconfirmar cada año) |
| `nino-2027` | 29–30 abr 2027 (grande) |
| `trabajo-2027` | 1 may 2027 (chica) |
| `puebla-2027` | 5 may 2027 (chica) |
| `madres-2027` | 9–11 may 2027 (grande) |
| `maestro-2027` | 15 may 2027 (chica) |
| `padrecorpus-2027` | 3–20 jun 2027 (chica: Corpus 3 jun + Padre 20 jun) |
| `grito-2027` | 14–17 sep 2027 (grande) |
| `raza-2027` | 12 oct 2027 (chica) |
| `muertos-2027` | 31 oct – 3 nov 2027 (grande) |
| `revolucion-2027` | 20 nov 2027 (chica) |

Procedimiento por ventana (el cron abre/cierra el evento activo, el grant de
LuckPerms y los avisos; el cofre no se surte a mano):

```sh
# 0. Antes de desplegar: deriva entre calendario, kits, ventanas, CJM y crontab.
python3 server/scripts/mx-events-check.py
mise run deploy                      # solo si cambió loot/config/scripts
# 1. Si el servidor estuvo apagado a medianoche, reparar a mano en labserv001:
REMOTE_DIR=/home/chris/services/minecraft \
  /home/chris/services/minecraft/scripts/mx-event.sh reconcile
# 2. En juego: redecorar 2–4 bloques de la fecha en la plaza.
# 3. Verificar: `mxevent status` en consola y
#    `lp group default permission info` muestra mxevent.<kit>.
# 4. Set manual (solo si hace falta) + grant del aviso:
#    mxevent set <kit>
#    lp group default permission set mxevent.<kit> true
#    lp group default permission unset mxevent.<kit-anterior>
```

El aviso de entrada sale en cada join durante la ventana (CJM no conoce el
estado de claim): es una aproximación aceptada. El día de repesca es el último
día de la ventana y se anuncia a las 09:00 con `mx-event.sh repesca <kit>`.

Cofre del evento — troubleshooting (fix-event-chest-open):

- **Click derecho no abre el loot** (antes se veía `Esta plaza está protegida…`):
  WorldGuard evalúa los cofres con `build` + `chest-access` juntos, así que una
  región con `build: deny` cancela el interact aunque `chest-access` esté en
  allow. Lo cubre la región `event-chest` (1 bloque en `3, 47, 0`, prioridad
  300): `build`/`chest-access`/`interact`/`use` = allow, `block-break`/
  `block-place`/`tnt`/explosiones = deny. Si falta: recrear con `rg flag ...`
  desde consola o restaurar `plugins/WorldGuard/worlds/world/regions.yml`
  (backup `regions.yml.bak-pre-event-chest`) con el servidor detenido.
- **Aviso de spawn protection vanilla**: `spawn-protection=16` cubre el cofre y
  WorldGuard avisa que no puede sobreescribirlo; es inofensivo para el claim
  (el evento de interacción sí dispara y el plugin abre su propio inventario).
- **Lock de BlockProt**: el cofre no debe tener lock (audit sin `ACCESS_DENIED`
  en esa coord). Si lo tiene, destrabarlo desde el menú de BlockProt.
- **Log del plugin**: `Interacción del cofre cancelada por otro plugin:` con
  jugador, coords, item y agachado = diagnóstico de quién bloquea.

Pilón presencial por grande (lo añade el cofre al lote base; `/reclamo` no lo da):

| Kit | Pilón que entrega el cofre |
|---|---|
| `posada-2026` | 16 cohetes + 8 galletas |
| `anonuevo-2027` | 16 cohetes + 16 galletas |
| `reyes-2027` | 16 pan |
| `amor-2027` | 16 galletas |
| `nino-2027` | 16 galletas + 1 pastel |
| `madres-2027` | 16 polvo de hueso + 4 flores |
| `grito-2027` | 16 cohetes tricolor |
| `muertos-2027` | 8 pan + 2 veladoras |

Las chicas no llevan pilón (solo su mini-detalle vía kit).

Crontab (labserv001, `CRON_TZ=America/Tijuana`; reinstalar tras editar
`server/scripts/mx-event.crontab`):

```sh
scp -P "$LABSERV_PORT" -i ~/.ssh/id_ed25519 server/scripts/mx-event.crontab \
  "$LABSERV_USER@$LABSERV_HOST:/tmp/mx-event.crontab"
ssh -p "$LABSERV_PORT" -i ~/.ssh/id_ed25519 "$LABSERV_USER@$LABSERV_HOST" \
  "(crontab -l 2>/dev/null | grep -v 'mx-event.sh'; grep -v '^#' /tmp/mx-event.crontab | grep -v '^$') | crontab -"
```

Rollback (quitar el stack de eventos; rsync nunca borra, limpiar a mano):

```sh
# Local: quitar par/pin (git revert) y crontab del host:
ssh -p "$LABSERV_PORT" "$LABSERV_USER@$LABSERV_HOST" "cd '$REMOTE_DIR/plugins' && rm -rf mx-event-chest.jar* MxEventChest custom-join-messages.jar* CustomJoinMessages mx-events"
ssh -p "$LABSERV_PORT" "$LABSERV_USER@$LABSERV_HOST" "(crontab -l 2>/dev/null | grep -v 'mx-event.sh') | crontab -"
# Revocar grants de ventana si quedó alguna abierta (consola survival):
#   lp group default permission unset mxevent.<kit>
# Y: mise run deploy && mise run restart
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
#   data/ (graves H2)         -> plugins/GravesX/data/
#   world/                    -> ./world/ (replace whole dir)
ssh -p "$LABSERV_PORT" "$LABSERV_USER@$LABSERV_HOST" "cd /home/chris/services/minecraft/plugins/Backuper/Backups && unzip -l '<name>.zip'"
mise run start  # boot hook re-applies sleep 20 automatically (or run live:apply on a running server)
```

Notes:

- Creative logs harmless `addDirectoryToBackup ... does not exist!` WARNs
  per backup (LuckPerms/BlockProt/waypoints/SimpleTP/GravesX are survival-only); the
  zip still contains its world + whitelist + AuthMe.
- Every `deploy` re-pushes the versioned `config.yml`, resetting Backuper's
  `lastBackup`/`lastChange` → the next cycle after a deploy backs up
  unconditionally once. Harmless.
- `backuper backup local` from the console always forces; the hourly
  scheduler is what skips on no-change.

### Monthly local archive (this machine, world history)

Once a month the survival **world only** is archived on the dev machine —
independent of Backuper's 24-zip rolling retention on labserv001 — so there
is a permanent history of how the server evolved:

- `archive/worlds/YYYY-MM-world.zip` contains `world/` only (no state files,
  jars, configs or logs); restore by unzipping into the survival root.
- `archive/worlds/YYYY-MM-world.json` records source Backuper zip + mtime,
  archived_at, byte size and sha256; `archive/worlds/archive.log` is the
  append-only run log. Directory is gitignored (host-only).
- `server/scripts/monthly-archive.sh` triggers a fresh `backuper backup local`
  on survival via tmux, downloads the newest zip, verifies `unzip -tq`, keeps
  only `world/`, and writes the archive atomically. It fails loudly if the
  server or Backuper is down (no silent skipped month).
- Scheduled by user systemd `mc-world-archive.timer` (1st at 03:30 America/Tijuana,
  `Persistent=true` so a missed month runs on next boot). Manual run:
  `mise run archive:monthly` (add `--month=YYYY-MM --force` to redo a month).
- ~150 MB/month; no rotation/pruning — archival is the point.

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
