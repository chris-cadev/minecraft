# Spec Delta

## MODIFIED Requirements

### Requirement: Server list with reference card design
The system SHALL render each configured world as its own block grouped by backend: a mode title ("Mundo supervivencia", "Mundo creativo"), one version line per world, Java + Bedrock rows with copyable address chip, icon-only copy button, and live dot, with the reference empty-state tone when no servers are configured. The copy button is progressive enhancement over manual text selection.

#### Scenario: Configured servers render as tabs
- **WHEN** two backends are configured at runtime
- **THEN** the system shows two tabs, each with its Java and Bedrock copyable addresses

#### Scenario: Worlds carry mode titles
- **WHEN** two backends are configured at runtime
- **THEN** each world block titles itself by game mode instead of the raw backend name

#### Scenario: Version lives on each world
- **WHEN** a world block renders
- **THEN** the system shows that world's version under its title instead of only a global banner

#### Scenario: Copy button copies the address
- **WHEN** a visitor activates Copiar on an address
- **THEN** the system copies the address to the clipboard and confirms visually

#### Scenario: Empty server configuration
- **WHEN** no servers are configured at runtime
- **THEN** the system shows a Spanish empty-state message in place of the tabs

### Requirement: Live server status on cards
The system SHALL show per-world activity from the presence writer as a captioned graph with the current inside/capacity numbers, plus a per-transport live dot (green when reachable, plain "Sin respuesta" when not). A failed read SHALL never break the page.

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

## ADDED Requirements

### Requirement: Worlds intro scans line by line
The system SHALL present the worlds intro as short single-idea lines (whitelist by nick, address over Discord, Java and Bedrock enter alike) instead of one dense paragraph, keeping each keyword exactly once across the section.

#### Scenario: Intro reads in under ten seconds
- **WHEN** a visitor scans the worlds section
- **THEN** each intro line carries a single idea short enough to read at a glance

### Requirement: Thin global version notice
The system SHALL keep a single short global line with only the update warning once each world shows its own version, so the warning is not repeated per world.

#### Scenario: Warning appears once
- **WHEN** two worlds render with their own version lines
- **THEN** the system shows the no-update warning a single time for the whole section
