# Proposal

## Why

There is no reproducible way to run a PaperMC server on `labserv001` today: no run script, no remote-deploy path from this machine, and no public-access story for players behind NAT/CGNAT. We need a single, env-driven workflow that deploys and keeps the server running under tmux at `/home/chris/services/minecraft`.

## What Changes

- Add remote PaperMC runtime on `labserv001`: `run.sh`, Paper jar fetch, `eula.txt` handling, Java launch flags, tmux session lifecycle in `/home/chris/services/minecraft`.
- Add env-driven configuration: `LABSERV_HOST`, `LABSERV_PORT`, `LABSERV_USER`, `REMOTE_DIR`, `MC_VERSION`/`PAPER_BUILD`, memory, `TMUX_SESSION`, tunnel settings in `.env` + `.env.example`; nothing hardcoded.
- Add `mise.toml` deploy automation on this machine: tasks to provision remote dir, sync/upload server files, start/stop/restart/status/logs/attach via SSH + tmux.
- Evaluate free tunnel alternatives as of Nov 2026 (playit.gg, Portwarp, Portmap.io, Localtonet, Pinggy, Tailscale/ZeroTier/NetBird, Cloudflare Tunnel, ngrok, FRP/Rathole self-hosted, portr.dev) and integrate the selected free option with persistent address, agent install + autostart, and player connection instructions.
- Document SSH prerequisites (key auth, Java 21 on remote, tmux present) and first-run flow.

## Capabilities

### New Capabilities

- `papermc-server`: lifecycle of the PaperMC server process on labserv001 (install jar, accept EULA, run under tmux, restart-safe flags, logs/console access).
- `remote-deploy`: SSH-based deploy from this computer to labserv001 driven by `.env` variables and `mise` tasks (provision, sync, start/stop/status).
- `server-tunnel`: public player access via a free tunnel agent on labserv001 (selection report, install/run, persistent endpoint, reconnect behavior).

### Modified Capabilities

- None — greenfield; `openspec/specs/` is currently empty.

## Impact

- New files in this repo: `mise.toml`, `.env.example`, `server/scripts/` run/deploy helpers, tunnel setup docs/scripts.
- Remote side effects on `labserv001`: creates/updates `/home/chris/services/minecraft`, installs/runs Paper jar + tunnel agent inside tmux sessions.
- Dependencies: SSH access to `labserv001`, Java 21 + tmux on remote, `mise` on local machine, one free tunnel account (e.g. playit.gg secret) stored in `.env` (never committed).
- Out of scope: world/plugin management, backups, monitoring/alerting, multi-server fleet, paid static-IP/VPS hosting.
