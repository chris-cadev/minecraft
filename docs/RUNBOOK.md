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
git grep -nE 'TUNNEL_SECRET=.+' -- . ':!.env.example' || true   # expect: no committed values
git status --short .env                                    # expect: ignored (no output)
grep -rn "secret" server/scripts/ | grep -v "SECRET" || true  # scripts never embed values
```

If a secret leaked: rotate it in the provider dashboard, update `.env`,
`mise run tunnel:start`, and purge shell history / tmux scrollback.
