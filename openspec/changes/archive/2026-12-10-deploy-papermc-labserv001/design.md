# Design

## Context

See `proposal.md` for motivation. Current state: `openspec/specs/` empty, `server/scripts/` empty, no `mise.toml`, no `.env`. Target remote is `labserv001` (`/home/chris/services/minecraft`), reachable over SSH, with tmux available (to verify) and unknown Java version. Local machine runs `mise` and deploys outward. Constraints from user: `.env`-driven host/port/user, Paper version via env, mise tasks, tmux supervision, free public tunnel.

Paper context (Nov 2026): current line is 26.x (e.g. 26.3, requires Java 25); 1.21.x pins (e.g. 1.21.11, requires Java 21) still resolve but are unsupported. Mojang uses year-based versioning (`26.1`…) — version handling treats `MC_VERSION` as an opaque string. Paper API v2 (`api.papermc.io/v2`) is sunset (410); resolution uses PaperMC Fill v3 (`https://fill.papermc.io/v3`), which also reports the per-version Java minimum and sha256 checksums enforced by `run.sh`.

## Goals / Non-Goals

**Goals:**
- One-command deploy + lifecycle from this repo (`mise run deploy|start|stop|restart|status|logs`).
- Reproducible remote runtime: env-pinned Paper jar, EULA gate, tmux session, memory flags.
- Free default tunnel with persistent vanilla-client address + documented fallback.
- No secrets or hosts committed; `.env.example` documents everything.

**Non-Goals:**
- Backups, world/plugin curation, metrics/monitoring, multi-node fleet.
- Paid static-IP/VPS path (noted only as escape hatch, e.g. GetAStatic ~$2/mo).
- systemd service (tmux chosen per user; autostart documented as best-effort via cron `@reboot`).

## Decisions

### 1. Default tunnel: playit.gg, fallback Portwarp

**Chosen:** playit.gg free as default; Portwarp free as documented fallback; Tailscale/NetBird as private-team option. portr.dev evaluated and rejected as default (see below).

**Rationale (Nov 2026 research, incl. https://portr.dev/):**
- playit.gg free: $0, includes Minecraft Java + Bedrock + voice/UDP presets, ~4 ports, persistent `*.at.ply.gg` address across restarts, no player-side software, Linux agent + secret-key auth — matches all spec requirements out of the box.
- Portwarp free: unlimited bandwidth, TCP+UDP+generic TCP included (playit.gg reserves custom TCP/TCP+UDP for $3/mo Premium), persistent endpoint, no player client — best fallback if a non-preset TCP need appears or anycast routing is poor.
- Rejected as default: Tailscale/ZeroTier/NetBird (free to 100 devices, P2P low-latency, but every player must install client — violates "no player client"); ngrok (no UDP on any plan per 2026 docs — Java-only, plus free URLs rotate); Pinggy free (temporary sessions — wrong for 24/7); Cloudflare Tunnel (HTTP-centric, poor fit for MC TCP/UDP); Portmap.io/Localtonet (viable free single-port tunnels — listed as alternates, smaller ecosystems than playit.gg); FRP/Rathole (excellent zero-middleman, but needs own VPS — no free relay); portr.dev (self-hosted ngrok alternative, AGPL-3.0, HTTP/TCP/WebSocket only — no documented UDP — requires own VPS + domain + wildcard DNS + Docker/Postgres/Caddy and open ports 2222/8001/30001-40001; Java TCP possible in theory but no hosted free relay and Bedrock UDP unsupported — wrong category for this use case, documented as self-host alternative only); paid port-forwarding VPN/dedicated IP (fastest/stable but paid — escape hatch only).
- Bedrock note: playit older RakNet tunnel broke with Bedrock 26.60 (Oct 2026); Bedrock support requires the newer NetherNet tunnel type + agent ≥1.2.0. Default design targets Java; Bedrock via NetherNet documented as optional.

**Alternatives considered:** listed above; full matrix lives in tasks (docs step) and summarized in `server-tunnel` spec report requirement.

### 2. `mise.toml` as single entrypoint, thin shell scripts underneath

`mise.toml` `[env]` loads `.env` (with `_.file` + redact for secrets); `[tasks.*]` wrap `server/scripts/*.sh` over `ssh -p $LABSERV_PORT -i $SSH_KEY $LABSERV_USER@$LABSERV_HOST`. Keeps logic testable in shell, UX in mise (`mise run deploy`, `mise tasks` discovery). Alternative (justfile/scripts only) rejected per user choice.

Env surface: `LABSERV_HOST`, `LABSERV_PORT` (default 22), `LABSERV_USER` (default `chris`), `SSH_KEY` (default `~/.ssh/id_ed25519`), `REMOTE_DIR` (default `/home/chris/services/minecraft`), `MC_VERSION` (default `1.21.11`), `PAPER_BUILD` (`latest` or number), `MC_MEMORY_MIN/MAX` (defaults `1G/4G`), `TMUX_SESSION` (default `minecraft`), `EULA` (`false`→`true`), `TUNNEL_PROVIDER` (`playit`), `TUNNEL_SECRET`, `TUNNEL_SESSION` (default `mc-tunnel`).

### 3. Remote `run.sh` idempotent lifecycle in tmux

`server/scripts/run.sh` (synced + executed remotely): checks Java against the per-version minimum from Fill (21 for 1.21.x, 25 for 26.x), resolves Paper jar via Fill v3 API (`/versions/$MC_VERSION` → `/builds/latest` unless pinned, sha256-verified), writes `eula.txt` from `$EULA`, then `tmux new-session -d -s $TMUX_SESSION` or `tmux send-keys` restart; `stop.sh` uses `say` + `stop` via `tmux send-keys` with timeout then kill. Logs via `tmux capture-pane` / `attach -t`. Alternative (systemd unit) rejected per user tmux preference; reboot persistence via `@reboot` cron entry calling `run.sh start` (best-effort, documented).

### 4. Sync strategy: rsync payload, never wipe world

`rsync -avz --exclude world* --exclude logs/` for code/config; jar resolved remotely (not shipped) to keep deploys small and version-pinned. Destructive `--delete-world` style flags excluded from v1. Alternative (scp tarball) rejected — rsync resumes and preserves perms.

### 5. Bedrock via Geyser + Floodgate (added Nov 25)

Bedrock players join the same Java world through Geyser-Spigot, with Floodgate so no Java account is needed. Both jars resolve `latest` from `download.geysermc.org` at deploy time (version-marked, never committed) and sync under `plugins/`. Bedrock serving needs UDP 19132 reachable — on the tunnel that means the playit NetherNet tunnel type; direct port-forwarding is the fallback.

## Risks / Trade-offs

- [playit.gg anycast routing not optimal on free] → Mitigation: document region pinning as Premium-only; fallback to Portwarp/Portmap.io test procedure in docs.
- [Tunnel agent must stay alive; free relays can jitter] → Mitigation: separate `mc-tunnel` tmux session + `mise run tunnel:status`, reconnect logic, status check in `deploy`.
- [Mojang `26.x` versioning breaks `1.`-assuming parsers] → Mitigation: treat `MC_VERSION` as opaque string; no regex assuming `1.` prefix.
- [tmux ≠ boot persistence] → Mitigation: cron `@reboot` documented; operator verifies after reboot; systemd noted as future path.
- [Secret leak via logs/history] → Mitigation: `TUNNEL_SECRET` redacted in mise, masked in scripts (`set +x` around secret use), `.env` gitignored.
- [labserv001 Java/tmux versions unknown] → Mitigation: `provision` preflight checks fail fast with install hints; first `mise run provision` is diagnostic.

## Migration Plan

1. Land `mise.toml`, `.env.example`, `server/scripts/{provision,deploy,run,start,stop,restart,status,logs,tunnel}.sh` + tunnel report doc (this change; no existing prod to migrate).
2. Operator: copy `.env.example` → `.env`, fill `LABSERV_HOST/USER/SSH_KEY/TUNNEL_SECRET`, `mise run provision` (installs Java 21 hint, creates remote dir, fetches jar).
3. Accept EULA (`EULA=true` + redeploy), `mise run deploy`, verify `status` + `logs`, share tunnel address.
4. Rollback: `mise run stop` halts remote Java; no local state to roll back; re-deploy previous `MC_VERSION`/`PAPER_BUILD` to downgrade (world downgrades unsupported — warn).

## Open Questions

- labserv001 distro + Java version (provision will detect; docs assume Debian/Ubuntu `openjdk-21-jre-headless` path with fallback notes).
- SSH port/key identity for labserv001 (defaulted to 22 / `~/.ssh/id_ed25519`; operator fills `.env`).
- RAM sizing on labserv001 (defaults 1G/4G; tune via env after load test).
- Is Bedrock/Geyser needed at v1? Design defaults to Java-only; NetherNet path documented but not implemented unless requested.
