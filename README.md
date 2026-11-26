# Minecraft (PaperMC on labserv001)

Env-driven PaperMC server on `labserv001` (`/home/chris/services/minecraft`),
deployed from this machine with `mise` over SSH, supervised by tmux, with a
free public tunnel for players behind NAT/CGNAT.

## First run

1. `cp .env.example .env` and fill in `LABSERV_HOST` (+ user/key if not defaults).
2. SSH preflight (must print a Java version and tmux version):
   ```sh
   ssh -p "${LABSERV_PORT:-22}" "${LABSERV_USER:-chris}@${LABSERV_HOST}" 'export PATH="$HOME/.local/share/mise/shims:$HOME/.local/bin:$PATH"; java -version; tmux -V'
   ```
   The `export` matters: non-interactive SSH never loads mise shims, so a
   mise-installed Java is invisible without it. Fill the `LABSERV_*` values
   in `.env` first (e.g. `set -a; . ./.env; set +a`), or substitute them by
   hand. Key auth required — no passwords under normal operation.
3. `mise run provision` — creates the remote dir, syncs helper scripts, checks
   Java (21+ for 1.21.x, 25+ for 26.x), tmux, rsync. Fails fast with install hints.
4. Accept the Mojang EULA: set `EULA=true` in `.env` (you agree to
   https://aka.ms/MinecraftEULA), then `mise run deploy`.
5. `mise run start`, then `mise run status` / `mise run logs`.
6. Public access: `mise run tunnel:install && mise run tunnel:start`,
   then `mise run tunnel:status` for the player-facing address.
   Details in `docs/tunnels/`; player instructions in `docs/PLAYER_ACCESS.md`.

## Everyday commands

| Command | Effect |
|---|---|
| `mise run deploy` | Sync payload (never wipes `world/`, `world_nether/`, `world_the_end/`), pin Paper jar + push Geyser NetherNet config (needs `GEYSER_NXS_TOKEN`) |
| `mise run geyser:config` | Render + push only `plugins/Geyser-Spigot/config.yml` from template + `.env` (0600 remote), then `mise run restart` to apply |
| `mise run start` / `stop` / `restart` | Lifecycle in tmux session `$TMUX_SESSION` (survives SSH disconnect) |
| `mise run status` / `logs` | Tmux + Java liveness / recent console (`tmux attach -t <session>` for console) |
| `mise run tunnel:install` / `tunnel:start` / `tunnel:status` | Free tunnel agent lifecycle (playit.gg default, Portwarp fallback) |
| `mise run whitelist:add <player>` / `remove` / `list` / `reload` / `on` / `off` | Hot whitelist on survival, direct to server (no restart, no local files, no DB writes); `remove` also kicks when online, Bedrock via `fwhitelist`; `creative:whitelist:*` twins for creative |

Secrets (`TUNNEL_SECRET`, `.env`) are never committed: `.env` is gitignored,
scripts mask the secret (`set +x`, stdin-piped, remote `0600` file).
Runbook + autostart: `docs/RUNBOOK.md`.
