# Tunnel operations

## How to run the default playit.gg agent under tmux on labserv001

1. Set in `.env`: `TUNNEL_PROVIDER=playit`, `TUNNEL_SECRET=<secret>`, `TUNNEL_SESSION=mc-tunnel`.
2. `mise run tunnel:install` — downloads the agent to `$REMOTE_DIR/.tunnel/`.
3. `mise run tunnel:start` — starts `tmux new-session -d -s $TUNNEL_SESSION` running the agent with the secret from env (scripts use `set +x` around secret use).
4. `mise run tunnel:status` — prints the published `host:port`. Share that whole string with players.
5. Reattach for console: `ssh labserv001 -t "tmux attach -t mc-tunnel"`.

## How to switch the provider to the Portwarp fallback

1. Create a Portwarp account, create a TCP tunnel (Java: local `25565`) and note the public endpoint + token.
2. Set `TUNNEL_PROVIDER=portwarp`, `TUNNEL_SECRET=<portwarp-token>` in `.env`.
3. `mise run tunnel:install && mise run tunnel:start && mise run tunnel:status`.
4. Update the player-facing address wherever you published the playit.gg one. No player-side change needed.

## How to evaluate portr.dev as a self-hosted alternative

Use this only if you want to operate your own edge (you run a VPS + domain).
portr.dev is **not** a hosted free relay.

1. Provision edge infra: VM with Docker, domain with `A @` + `A *` wildcard records, Cloudflare API token (or Route53), open ports `8000/8001` (+`2222` for SSH transport) and `30001–40001` for TCP tunnels.
2. Deploy the Portr server (`caddy` + `server` + `postgres`) via the upstream `docker-compose.prod.yaml`.
3. On `labserv001`, install the Portr client and run `portr tcp 25565` (or `portr tcp 127.0.0.1:25565`); the server assigns a public port from `30001–40001`.
4. Confirm limits before promising Bedrock: Portr documents HTTP/TCP/WebSocket only — no UDP — so Minecraft Java (TCP) is tunnelable in theory, Bedrock (UDP 19132) is not.
5. Record the decision: self-host cost + maintenance vs free hosted relays (playit.gg/Portwarp). See [Explanation](explanation.md).

## How to rotate a leaked tunnel secret

1. Revoke/regenerate the secret in the provider dashboard.
2. Update `.env` locally (`TUNNEL_SECRET=<new>`), never commit it.
3. `mise run tunnel:start` (restart agent), `mise run tunnel:status` to confirm the endpoint.
4. Check for leaks: `git grep TUNNEL_SECRET` must show no committed values; check shell history and tmux scrollback.

## How to diagnose "players can't connect"

1. `mise run status` — is the PaperMC Java process alive in `$TMUX_SESSION`?
2. `mise run tunnel:status` — is the agent session alive and showing the expected endpoint?
3. Can *you* connect locally on labserv001 (`mcstatus` / `nc -vz 127.0.0.1 25565`)? If not, fix the server before the tunnel.
4. Java vs Bedrock mismatch? Java needs TCP 25565; Bedrock needs UDP 19132 + correct tunnel type (playit.gg NetherNet for Bedrock ≥26.60).
5. Version mismatch (`Outdated client/server`) is not a tunnel fault — align `MC_VERSION` with players' clients.
