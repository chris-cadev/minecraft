# www-cloudflare Specification

## Purpose

Public ingress for the Minecraft guide site on labserv001 goes exclusively through a Cloudflare tunnel sidecar, following the proven net.chrislabs/www pattern of one provisioning service plus one long-running service sharing a single credentials bind.

## Requirements

### Requirement: One-shot tunnel provisioning service
The system SHALL provide a one-shot `cloudflare` compose service that provisions the tunnel (login, create, route dns) without running persistently.

#### Scenario: Provision tunnel credentials
- **WHEN** an operator runs the one-shot service with `docker compose run --rm cloudflare`
- **THEN** the system authenticates with Cloudflare and writes the tunnel credentials plus `config.yml` into the shared `./.cloudflare` bind.

#### Scenario: Provisioning leaves no running container
- **WHEN** the provisioning command finishes
- **THEN** no `cloudflare` container remains running.

### Requirement: Long-running tunnel shares the same credentials bind
The system SHALL provide a long-running `www_cloudflare` compose service that runs `tunnel run <TUNEL>` and mounts the exact same `./.cloudflare:/home/nonroot/.cloudflared` bind as the provisioning service.

#### Scenario: Tunnel connects on deploy
- **WHEN** an operator starts `www` plus `www_cloudflare` with prepared `./.cloudflare/` credentials
- **THEN** the system connects the tunnel and routes the configured hostname to `http://www:4321` over the shared compose network.

#### Scenario: Credentials written by provisioning are read by the tunnel
- **WHEN** provisioning writes or rotates files in `./.cloudflare/`
- **THEN** a subsequent (re)start of `www_cloudflare` picks them up with no image rebuild.

### Requirement: No public host ports for the site behind the tunnel
The system SHALL serve the public site on labserv001 exclusively via the tunnel, with `www` exposing its SSR port only inside the compose network.

#### Scenario: Tunnel is the only public ingress
- **WHEN** the labserv001 stack is up
- **THEN** the public hostname serves the site over HTTPS via Cloudflare while no `www` host port is published to the LAN.

#### Scenario: Sibling services stay non-public
- **WHEN** the labserv001 stack is up
- **THEN** `admin` remains reachable only on loopback and `applier` publishes no ports at all.

### Requirement: Tunnel credentials never committed or baked
The system SHALL keep `./.cloudflare/` credentials and `www/.env` out of git and out of built images.

#### Scenario: Fresh clone has no credentials
- **WHEN** an operator clones the repo or builds `mc-www` images
- **THEN** no tunnel certificate, tunnel ID JSON, or `config.yml` is present in git or inside the image layers.
