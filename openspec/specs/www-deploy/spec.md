# www-deploy Specification

## Purpose

Delivery and activation of the Minecraft guide site on labserv001 under mc.chrislabs.net, from registry images to a verified live tunnel behind repo-driven mise tasks.

## Requirements

### Requirement: Fixed public identity behind the tunnel

The system SHALL serve the www stack on labserv001 under hostname `mc.chrislabs.net` via tunnel `mc_www` routing to `http://www:4321` over the shared compose network.

#### Scenario: Tunnel runs the pinned name

- **WHEN** the operator starts `www_cloudflare` with prepared credentials
- **THEN** the sidecar runs `tunnel run mc_www` and connects without image rebuild.

#### Scenario: Public hostname reaches the SSR service

- **WHEN** a visitor opens `https://mc.chrislabs.net`
- **THEN** Cloudflare serves the `www` SSR response over HTTPS with status 200.

### Requirement: Registry images pullable on labserv001

The system SHALL deliver `mc-www`, `mc-admin` and `mc-applier` images through `registry:5000` so that a push from the repo host is pullable on `labserv001` over plain HTTP with authentication.

#### Scenario: Push here, pull there

- **WHEN** the operator runs the push flow on the repo host and a pull on `labserv001`
- **THEN** all three images resolve at the pinned tag with no TLS or auth error.

#### Scenario: Registry name resolves on labserv001

- **WHEN** `labserv001` resolves `registry` or contacts the registry endpoint
- **THEN** it reaches the labserv002 registry (hosts entry) instead of failing DNS.

### Requirement: Target directory mirrors the proven layout

The system SHALL host the deployed stack at `~/services/net.chrislabs/mc/www` on `labserv001` with both compose files and a host-only `.cloudflare/` bind, mirroring `~/services/net.chrislabs/www`.

#### Scenario: Stack files present without secrets in git

- **WHEN** an operator inspects the target directory after sync
- **THEN** both compose files are present, `.cloudflare/` holds credentials with restrictive permissions, and a fresh repo clone contains no tunnel secrets.

### Requirement: Mise-driven remote tunnel provisioning

The system SHALL provide `mise run www:tunnel-provision`, executed from the repo host, that provisions the tunnel on `labserv001` over SSH without committing secrets: reuse of the existing account certificate, tunnel create, DNS route, and `config.yml` ingress to `http://www:4321`.

#### Scenario: First provisioning creates tunnel and DNS

- **WHEN** the operator runs the provision task with no prior tunnel state in the target directory
- **THEN** the tunnel `mc_www` exists, the DNS route for `mc.chrislabs.net` exists, and `config.yml` points the hostname at `http://www:4321` with a catch-all 404.

#### Scenario: Reprovisioning is safe to repeat

- **WHEN** the operator reruns the provision task with the tunnel already created
- **THEN** the task succeeds without duplicating the tunnel or breaking the existing route.

#### Scenario: Browser login only as fallback

- **WHEN** no reusable account certificate exists on `labserv001`
- **THEN** the task falls back to an interactive `tunnel login` step that explains the browser action instead of failing silently.

### Requirement: Deploy verifies live isolation and data survival

The system SHALL deploy via pull plus `up -d www www_cloudflare` against the target directory and verify public reachability, port isolation, and whitelist data survival across a restart.

#### Scenario: Public site isolated correctly

- **WHEN** the stack is up on `labserv001`
- **THEN** the public hostname returns 200, `www` publishes no host ports, `admin` stays loopback-only, and `applier` publishes nothing.

#### Scenario: Whitelist survives a restart

- **WHEN** the operator submits a test whitelist request and restarts the compose stack
- **THEN** the test row is still present, and removing it afterwards leaves no test data behind.
