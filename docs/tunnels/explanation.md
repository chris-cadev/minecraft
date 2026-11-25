# Why a tunnel, and why playit.gg

## Why a tunnel at all

Home/office networks sit behind NAT, often carrier-grade NAT (CGNAT): there
is no public IP to port-forward, and the router may not be under your
control. A tunnel inverts the connection — an agent on `labserv001` dials
*out* to a public edge, and players connect to that edge. No inbound firewall
rule, no router login.

## Why TCP vs UDP decides everything

- Minecraft **Java** speaks **TCP** (default 25565): ordered, reliable —
  chunk and inventory state.
- Minecraft **Bedrock** speaks **RakNet over UDP** (default 19132):
  low-latency, loss-tolerant.

A provider that lacks UDP (ngrok on any plan; portr.dev per current docs)
can carry Java but never Bedrock. Any comparison that ignores this column
will mislead — hence the [Reference](reference.md) table leads with it.

## Why playit.gg is the default

It is the only option that simultaneously satisfies all four spec
constraints: free for Java *and* Bedrock UDP, persistent address across
restarts, no player-side software, and a hosted relay (no VPS to operate).
The costs are known and acceptable: shared-anycast routing on free (region
pinning is Premium-only) and custom TCP/TCP+UDP behind the $3/mo Premium.
Portwarp free covers those Premium gaps (generic TCP, unlimited bandwidth),
so it is the natural fallback if anycast routing or a non-preset port
becomes the problem.

## Where portr.dev fits (and why it is not the default)

[portr.dev](https://portr.dev/) is a self-hosted ngrok alternative (Go,
AGPL-3.0, ~3k stars, v2.1.0 Nov 2026) with an admin dashboard, request
inspector/replay, and HTTP/TCP/WebSocket tunnels. That is a different
category from playit.gg/Portwarp:

1. **No hosted free relay.** You operate the edge: VPS + Docker, your own
   domain with wildcard DNS, Cloudflare/Route53 token, Postgres + Caddy,
   and open ports (`8000/8001`, `2222`, plus `30001–40001` for TCP).
2. **No UDP.** Docs cover HTTP, TCP (`portr tcp 9000` → assigned public
   port in `30001–40001`), WebSocket — no UDP tunnel type. Java is
   tunnelable in theory; Bedrock (UDP 19132) is not.
3. **Operational cost.** Backups, upgrades, TLS, and uptime become your job
   — the opposite of what a free relay buys a small friend-group server.

So portr.dev is the right answer when the goal is *owning the edge*
(teams, data control, custom domains on your infra), alongside FRP/Rathole
— FRP even keeps UDP. It is the wrong answer when the goal is *exposing one
Minecraft server for free with no extra infrastructure*, which is this
project's goal. We document it so a future "run our own edge" decision
starts from facts, not rediscovery.

## What could change the decision

- Bedrock becomes primary → re-evaluate Portwarp vs playit.gg NetherNet quality; portr.dev still excluded (no UDP).
- Free-relay latency proves unplayable → paid dedicated IP/VPN (~$2/mo) or self-hosted FRP on a nearby VPS.
- Team needs internal-only play with lowest latency → Tailscale/NetBird mesh (every player installs the client).
