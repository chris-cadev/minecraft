# Tasks

## 1. Env and repo scaffolding

- [x] 1.1 Create `.env.example` with all vars (LABSERV_HOST/PORT/USER/SSH_KEY/REMOTE_DIR, MC_VERSION/PAPER_BUILD, MC_MEMORY_MIN/MAX, TMUX_SESSION, EULA, TUNNEL_PROVIDER/SECRET/TUNNEL_SESSION) and verify `mise run` fails with naming-missing-var message when `.env` is absent.
- [x] 1.2 Add `.gitignore` entries for `.env` and `server/work/` and verify `git status` does not show `.env` after copying from example.
- [x] 1.3 Document SSH preflight (key auth, `ssh -p $LABSERV_PORT $LABSERV_USER@$LABSERV_HOST "java -version; tmux -V"`) in README/GETTING_STARTED and verify the documented command runs as written against labserv001.

## 2. Remote PaperMC runtime (`papermc-server`)

- [x] 2.1 Implement `server/scripts/run.sh` (Paper API resolve `$MC_VERSION`/`$PAPER_BUILD`, `eula.txt` gate on `$EULA`, `java -Xms$MC_MEMORY_MIN -Xmx$MC_MEMORY_MAX -jar paper.jar nogui`) and verify `run.sh --help`/dry-run prints resolved jar URL and flags without starting Java.
- [x] 2.2 Implement tmux lifecycle (`start/stop/restart` via `tmux new-session -d -s $TMUX_SESSION` + `send-keys "say"/"stop"`, reattach via `tmux attach -t`) and verify start survives SSH disconnect and restart replaces the Java PID on labserv001.
- [x] 2.3 Add `status`/`logs` helpers (`tmux has-session`, `pgrep -f paper.jar`, `tmux capture-pane -p`) and verify they correctly report running vs stopped states.

## 3. Mise deploy automation (`remote-deploy`)

- [x] 3.1 Create `mise.toml` with `[env]` loading `.env` (redacted secrets) and tasks `provision`, `deploy`, `start`, `stop`, `restart`, `status`, `logs` shelling out to `server/scripts/*.sh` over `ssh -p $LABSERV_PORT -i $SSH_KEY`; verify `mise tasks` lists all tasks and `mise run status` reaches labserv001.
- [x] 3.2 Implement `provision` (mkdir `$REMOTE_DIR`, preflight Java 21+/tmux/rsync checks with install hints) and verify it fails fast with actionable message when Java 21 is missing.
- [x] 3.3 Implement `deploy` sync (`rsync -avz --exclude world* --exclude logs/`, remote jar resolve, no world wipe) and verify repeat deploys preserve `world/` while updating scripts/configs.

## 4. Free tunnel integration (`server-tunnel`)

- [x] 4.1 Write Nov 2026 tunnel comparison doc (playit.gg, Portwarp, Portmap.io, Localtonet, Pinggy, Tailscale/ZeroTier/NetBird, Cloudflare Tunnel, ngrok, FRP/Rathole, portr.dev: cost, Java/UDP-Bedrock, player-client need, persistence) as Diataxis-structured docs in `docs/tunnels/` (tutorial / how-to / reference / explanation) recording playit.gg default + Portwarp fallback and verify a reviewer can reproduce the selection from the table.
- [ ] 4.2 Implement `tunnel:install`/`tunnel:start`/`tunnel:status` for the default provider (agent download, `$TUNNEL_SECRET` from `.env`, dedicated `mc-tunnel` tmux session, secret masked with `set +x`) and verify `tunnel:status` shows the persistent public address.
- [ ] 4.3 Verify vanilla-client join through the published address and tunnel auto-reconnect after network drop; record the player-facing address + Bedrock/NetherNet caveat in docs and verify the documented address connects.

## 5. End-to-end verification

- [ ] 5.1 Run full flow on labserv001 (`provision` → accept EULA → `deploy` → `status`/`logs` → vanilla join → `restart` → `stop`/`start`) and verify server stays up in tmux after SSH close.
- [x] 5.2 Add cron `@reboot` autostart note and runbook (common failures: bad MC_VERSION, missing Java, tmux name clash, secret leak check with `git grep TUNNEL_SECRET`) and verify each runbook command executes as documented.

## 7. Creative flat server (second instance, 2G)

- [x] 7.1 Parameterize run.sh identity (`server-port`/`level-type` ensure, Geyser port pre-seed/patch, fill-unset `.env` loader) + `creative:*` mise tasks (own dir/session `minecraft-creative`, Java 25566, Geyser 19133, 1G/2G) and verify creative boots flat while survival stays untouched.
- [x] 7.2 Wire creative NetherNet token (`GEYSER_NXS_TOKEN_CREATIVE` → `creative:geyser-config`, template render 0600, port 19133) and verify creative registers via NXS signaling after restart.

## 6. Bedrock support via Geyser (added Nov 25: play latest 26.3 on Java + Bedrock)

- [x] 6.1 Fetch Geyser-Spigot + Floodgate-Spigot (`GEYSER_VERSION`/`GEYSER_BUILD`, `FLOODGATE_VERSION`/`FLOODGATE_BUILD`, `latest` supported) into `server/plugins/` at deploy time (version-marked, jars gitignored) and verify the 26.3 server boots with the Bedrock listener on UDP 19132.
- [ ] 6.2 Verify Bedrock-client join (Floodgate: no Java account needed) through the published address; Java-client join on the same world.
