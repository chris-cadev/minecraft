# Spec Delta

## MODIFIED Requirements

### Requirement: Server list grouped by world
The system SHALL render each configured world as a compact block: the world title, its activity graph panel, and one row per transport address carrying only the edition label, the address, the status dot and the copy control. The world block SHALL NOT render a prose per-world description; every configured address stays visible without interaction, copying remains progressive enhancement over manual text selection, and the reference empty-state tone applies when no servers are configured.

#### Scenario: All addresses visible without interaction
- **WHEN** two worlds are configured, each with a Java and a Bedrock address
- **THEN** the page shows four address rows under two world titles, with nothing hidden behind a control

#### Scenario: World descriptions do not fill the list
- **WHEN** a world has a configured description
- **THEN** the worlds list does not render that prose (the activity graph is the visual summary), and the configuration field itself is untouched for other consumers

#### Scenario: World headings keep the hierarchy
- **WHEN** an assistive technology parses the servers section
- **THEN** each world is announced as a heading one level below the section heading, in configured order

#### Scenario: Empty server configuration
- **WHEN** no servers are configured at runtime
- **THEN** the system shows the Spanish empty-state message in place of the list

#### Scenario: Narrow viewport
- **WHEN** the section is viewed at 390px width
- **THEN** the longest address wraps or shrinks inside its row, the page shows no horizontal overflow, and each copy control remains reachable at 44px

### Requirement: Status badge per transport address
The system SHALL show live status as a compact colored dot carrying a screen-reader label (green when the transport answers, amber when unreachable), one per address row, instead of a visible prose status chip. An entry with no address to test ("IP por mensaje privado") SHALL NOT show a dot.

#### Scenario: Java answers with counts and Bedrock answers without
- **WHEN** a world's Java transport reports 3/20 and its Bedrock transport answers without counts
- **THEN** both rows show a green dot with accessible labels "En línea · 3/20" and "En línea" respectively, and neither row displays visible status text

#### Scenario: Private-IP entry has no dot
- **WHEN** a configured entry has no host and displays "IP por mensaje privado"
- **THEN** that row shows no status dot and makes no "Sin respuesta" claim about a server that was never probed

#### Scenario: Unreachable transport
- **WHEN** a transport address does not answer
- **THEN** its dot is amber with an accessible label that conveys "Sin respuesta" without claiming the world is empty

#### Scenario: Transport rows of one world stay together
- **WHEN** a visitor reads a world group with two transports
- **THEN** the two rows appear adjacent under that world's heading, never separated by rows of another world

### Requirement: Activity summary once per world
The system SHALL present each world's activity exactly once, inside the world block, as the hourly curve graph with two numbers beside it: players currently inside above the world capacity. The numbers and the curve SHALL refresh from the same background presence poll as the row indicators, and no prose activity line or badge SHALL repeat these figures.

#### Scenario: Two transports, one graph
- **WHEN** a world group renders with a Java row and a Bedrock row
- **THEN** one graph panel with the two numbers appears for the world and the address rows repeat none of it

#### Scenario: Counts update live
- **WHEN** the presence poll reports 4 players inside a 20-capacity world
- **THEN** the panel shows 4 above 20 and an accessible summary of the graph names both numbers

#### Scenario: No activity data yet
- **WHEN** a world has no measured activity yet
- **THEN** the panel shows the quiet placeholder state with both numbers as "—" and the address rows still render normally

#### Scenario: Unreachable is not empty
- **WHEN** a world's backend is unreachable
- **THEN** the numbers show "—" with the no-response state rather than a "0" that would claim an empty world

### Requirement: Live server status on cards
The system SHALL ping each configured server at request time (Java SLP over TCP, Bedrock RakNet over UDP, 2.5s timeout, 30s cache) and convey the result through the compact per-row status dot and the world's activity numbers rather than visible prose. A ping failure SHALL never break the page.

#### Scenario: Reachable server shows players
- **WHEN** a configured server answers the ping with 3/20 players
- **THEN** the world's activity panel shows 3 above 20 and the row's accessible label reads "En línea · 3/20"

#### Scenario: Unreachable server degrades gracefully
- **WHEN** a configured server does not answer within the timeout
- **THEN** the row shows the amber dot with its "Sin respuesta" accessible label and the page still returns 200

#### Scenario: Bedrock NetherNet reachable without player counts
- **WHEN** a Bedrock server ignores the RakNet ping (NetherNet transport) but accepts TCP on its port
- **THEN** that row's accessible label says "En línea" with no counts instead of "Sin respuesta"

#### Scenario: Bedrock shares its backend Java count
- **WHEN** a Bedrock transport has no counts of its own and a Java server is online with counts
- **THEN** the Bedrock row's accessible label carries the Java counts (same backend)

## ADDED Requirements

### Requirement: Icon-only copy control
The system SHALL render the copy control as an icon button without a visible text label, with an accessible name that says what it copies. Activating it SHALL confirm by swapping the icon to a copied glyph briefly and announcing the result accessibly, without reflowing the row.

#### Scenario: Copy from the icon
- **WHEN** a visitor activates a copy button
- **THEN** the address is copied to the clipboard and the icon swaps to the copied glyph for about 1.5 s, returning without changing the row's layout

#### Scenario: Screen readers get a name
- **WHEN** keyboard or screen-reader focus lands on a copy button
- **THEN** its accessible name includes "Copiar" and identifies it as copying the address

#### Scenario: Announcement without text swap
- **WHEN** the copy succeeds or fails
- **THEN** the result is announced to assistive technology (copied / select the text manually) while the visible button keeps only the icon state

#### Scenario: Manual path without JavaScript
- **WHEN** JavaScript is unavailable
- **THEN** the address text in the row remains selectable for manual copying and the rows render unchanged

### Requirement: Worlds section microcopy stays minimal
The system SHALL keep each visible paragraph in the worlds section, other than the preserved short password clause, to at most 240 characters, and SHALL still state exactly once: how whitelist access works, which version the group plays, the first-connect `/register` step, and the "IP por mensaje privado" meaning. The short password-visibility clause SHALL be preserved verbatim from its shared source.

#### Scenario: Paragraphs stay short
- **WHEN** the section renders with worlds configured
- **THEN** no paragraph other than the password clause exceeds 240 characters

#### Scenario: Essentials survive the compression
- **WHEN** a returning friend opens the section looking for the fast path
- **THEN** the section states once each: whitelist by nick in Discord, the announced version, `/register` on first connect, and the password clause exactly as its shared source defines it

#### Scenario: No duplicated explanation
- **WHEN** a private-IP row and the closing note both render
- **THEN** the "IP por mensaje privado" explanation appears in the row as a short phrase and its full meaning is stated once, not repeated per entry
