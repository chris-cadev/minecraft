# Tunnel providers and wiring

## 1. Provider comparison (researched Nov 2026)

| Provider | Cost (Nov 2026) | Java TCP 25565 | Bedrock UDP 19132 | Player installs client? | Address persistence | Notes / source |
|---|---|---|---|---|---|---|
| playit.gg **(default)** | Free; Premium $3/mo | Yes (preset) | Yes — NetherNet type, agent ≥1.2.0 (old RakNet broke with Bedrock 26.60, Oct 2026) | No | Persistent `*.at.ply.gg:port` on free | ~4 ports free; custom TCP/TCP+UDP, HTTPS, SSH = Premium; free routing is shared anycast |
| Portwarp **(fallback)** | Free; PRO $2.99/mo (32 tunnels) | Yes | Yes | No | Persistent; custom domain = PRO | Unlimited bandwidth; 16 game presets; TCP+UDP+generic TCP on free |
| Portmap.io | Free tier (OpenVPN for 25565) | Yes | Yes | No | Yes | Region selectable; smaller ecosystem |
| Localtonet | Free client TCP+UDP | Yes | Yes | No | Yes | Easy desktop client |
| Pinggy | Free incl. TCP/UDP; temp sessions | Yes | Yes | No | Free = temporary | Good for testing, wrong for 24/7 |
| Tailscale / ZeroTier / NetBird | Free ~100 devices | Yes (private net) | Yes (private net) | **Yes — every player** | Stable private IPs | P2P low-latency; private-team only |
| Cloudflare Tunnel | Free (Cloudflare account) | Poor (HTTP-centric) | No | No | Stable | Wrong tool for MC TCP/UDP |
| ngrok | Free + paid; card required for TCP | Java-only (TCP) | **No UDP on any plan** | No | Free URLs rotate | Bandwidth caps on free |
| FRP / Rathole (self-host) | Free software; needs own VPS | Yes | Yes (FRP) | No | Your own IP/domain | Most capable, most to configure |
| **portr.dev** (self-host alt.) | Free software (AGPL-3.0); needs own VPS + domain | TCP possible in theory | **No — no documented UDP** | No | Your own domain/ports | Self-hosted ngrok alternative (Go, v2.1.0 Nov 2026): HTTP/TCP/WebSocket only; server = Docker (caddy + server + postgres), wildcard DNS + Cloudflare token, open `2222/8000/8001` + `30001–40001`; client `portr tcp 25565` gets assigned public port from range |

Verdict: default stays **playit.gg**, fallback **Portwarp**. **portr.dev** is
documented as a self-host alternative only: it has no hosted free relay and
no UDP, so it cannot carry Bedrock and adds VPS/domain maintenance for Java.

Sources: https://playit.gg/, https://portwarp.com/, https://portr.dev/,
https://portr.dev/docs/client/tcp-tunnel, https://portr.dev/docs/server,
vendor pricing/docs pages checked Nov 2026.

## 2. Environment variables

| Var | Default | Purpose |
|---|---|---|
| `TUNNEL_PROVIDER` | `playit` | `playit` / `portwarp` / `portr` (self-host) |
| `TUNNEL_SECRET` | — (required) | Provider secret/token; from `.env` only, never committed, masked in logs |
| `TUNNEL_SESSION` | `mc-tunnel` | tmux session name for the agent on labserv001 |

## 3. Commands

| Command | Effect |
|---|---|
| `mise run tunnel:install` | Install agent to `$REMOTE_DIR/.tunnel/` on labserv001 |
| `mise run tunnel:start` | (Re)start agent in `$TUNNEL_SESSION` tmux session |
| `mise run tunnel:status` | Show agent liveness + published `host:port` |
| `ssh labserv001 -t "tmux attach -t mc-tunnel"` | Attach to agent console |

## 4. Ports and protocols

- Minecraft Java: **TCP 25565** (`server-port`).
- Minecraft Bedrock: **UDP 19132**.
- RCON (optional): TCP 25575.
- Portr edge (if self-hosting): `8000` admin/API, `8001` proxy/WebSocket, `2222` SSH transport, `30001–40001` TCP tunnel ingress.
