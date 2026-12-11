# server-tunnel Specification

## Purpose

Defines how players reach the labserv001 PaperMC server from the public internet via a free tunnel when direct port forwarding is unavailable.

## Requirements

### Requirement: Tunnel alternatives report

The change SHALL document a Nov 2026 comparison of free options (playit.gg, Portwarp, Portmap.io, Localtonet, Pinggy, Tailscale/ZeroTier/NetBird, Cloudflare Tunnel, ngrok, FRP/Rathole, portr.dev) with cost, Java/Bedrock UDP support, client requirements, persistence, and the selected default.

#### Scenario: Reviewable selection

- **WHEN** a reviewer reads the tunnel report
- **THEN** they can see why the default was chosen and what to switch to if constraints change

### Requirement: Default free tunnel without player client

The default tunnel SHALL be free for Minecraft Java, SHALL give a persistent address across restarts, and SHALL NOT require players to install extra software.

#### Scenario: Friend joins with vanilla client

- **WHEN** the tunnel agent is running and a player enters the published address in vanilla Minecraft Java
- **THEN** they connect to the labserv001 server without installing tunnel software

### Requirement: Tunnel agent lifecycle on labserv001

The tunnel agent SHALL be installable via deploy tasks, SHALL run supervised (tmux session or autostart on reboot where possible), and SHALL reconnect automatically after network drops.

#### Scenario: Reconnect after drop

- **WHEN** the network drops and recovers while the server is up
- **THEN** the tunnel agent re-establishes the same published endpoint without manual intervention where the provider supports it

### Requirement: Tunnel secret handling

Tunnel credentials (e.g. playit.gg secret) SHALL come from `.env` (`TUNNEL_PROVIDER`, `TUNNEL_SECRET`), SHALL never be committed, and SHALL be masked in logs.

#### Scenario: Secret not leaked

- **WHEN** deploy or logs run with a tunnel secret configured
- **THEN** no output or committed file contains the secret value
