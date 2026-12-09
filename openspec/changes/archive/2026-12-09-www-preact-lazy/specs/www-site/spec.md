# Spec Delta

## MODIFIED Requirements

### Requirement: Live server status on cards
The system SHALL show per-world activity from the presence writer as a captioned graph with the current inside/capacity numbers, plus a per-transport live dot (green when reachable, plain "Sin respuesta" when not). Before hydration the card SHALL show an accessible loading shell, never a zero count. Without JavaScript the cards show their addresses with a static neutral status line. A failed read SHALL never break the page.

#### Scenario: Reachable server shows players
- **WHEN** a configured server answers the ping with 3/20 players
- **THEN** the system shows "En línea · 3/20" on its card

#### Scenario: Unreachable server degrades gracefully
- **WHEN** a configured server does not answer within the timeout
- **THEN** the system shows "Sin respuesta" on its card and the page still returns 200

#### Scenario: Bedrock NetherNet reachable without player counts
- **WHEN** a Bedrock server ignores the RakNet ping (NetherNet transport) but accepts TCP on its port
- **THEN** the system shows "En línea" without player counts instead of "Sin respuesta"

#### Scenario: Bedrock shares its backend Java count
- **WHEN** a Bedrock card has no counts of its own and a Java server is online with counts
- **THEN** the system shows the Java counts on the Bedrock card too (same backend)

#### Scenario: Graph explains itself at a glance
- **WHEN** a first-time visitor looks at a world block
- **THEN** the system shows a short visible caption naming what the graph measures, without needing assistive technology

#### Scenario: First paint shows a loading shell, not a zero
- **WHEN** a visitor opens the landing before the presence data arrives
- **THEN** the card shows the server address plus an accessible loading indicator and no player count

#### Scenario: No JavaScript still gets the guide
- **WHEN** a visitor opens the landing with JavaScript disabled
- **THEN** the page returns 200 with the full guide content and the cards show their addresses with a static neutral status line

## ADDED Requirements

### Requirement: Dynamic zones hydrate on demand
The system SHALL defer presence and donation data below the fold until the zone is about to be seen or the browser is idle, instead of computing it during server render.

#### Scenario: Traffic widget loads when scrolled into view
- **WHEN** a visitor scrolls the traffic widget into view
- **THEN** the system fetches its data and replaces the skeleton with numbers and curve

#### Scenario: Donation bar loads when the browser is idle
- **WHEN** the landing finishes first paint and the browser goes idle
- **THEN** the system fetches the donation summary and replaces the bar skeleton

### Requirement: Landing HTML is edge-cacheable
The system SHALL serve the landing with a public cache header allowing the edge to keep a snapshot for 60 seconds and serve stale snapshots for up to 5 minutes while revalidating in the background.

#### Scenario: First visitor after idle gets a snapshot
- **WHEN** a visitor opens the landing after a period without traffic
- **THEN** the edge serves the cached snapshot immediately without waiting for origin render

#### Scenario: Snapshot revalidates in background
- **WHEN** a snapshot is served stale
- **THEN** the edge refreshes it from origin without blocking the visitor

### Requirement: Lightweight health endpoint
The system SHALL expose `GET /salud` returning 200 with a minimal body and no page render nor heavy database work, suitable for container healthchecks and uptime monitors.

#### Scenario: Healthcheck does not render the landing
- **WHEN** the container orchestrator probes `GET /salud`
- **THEN** the system answers 200 without rendering any page or running presence rollups
