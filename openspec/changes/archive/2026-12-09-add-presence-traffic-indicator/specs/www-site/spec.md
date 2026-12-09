# Spec Delta

## MODIFIED Requirements

### Requirement: Live server status on cards
The system SHALL show per-world activity from the presence writer as a captioned graph with the current inside/capacity numbers, plus a per-transport live dot (green when reachable, plain "Sin respuesta" when not), rendered from the newest recorded sample without blocking the response on a live probe. A 0-player sample shows "En línea · 0/20", never "Sin respuesta". Before hydration the card SHALL show an accessible loading shell, never a zero count. Without JavaScript the cards show their addresses with a static neutral status line. A failed read SHALL never break the page.

#### Scenario: Reachable server shows players
- **WHEN** the newest sample for a configured server reports 3/20 players
- **THEN** the system shows "En línea · 3/20" on its card

#### Scenario: Empty server is not unreachable
- **WHEN** the newest sample for a configured server reports 0/20 players
- **THEN** the system shows "En línea · 0/20" and not "Sin respuesta"

#### Scenario: Unreachable server degrades gracefully
- **WHEN** a configured server has no successful probe in its newest sample
- **THEN** the system shows "Sin respuesta" on its card and the page still returns 200

#### Scenario: Rendering does not wait on a probe
- **WHEN** a visitor opens the home page
- **THEN** the system renders the badge from the recorded sample without blocking the response on a live probe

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

### Requirement: Server cards refresh while open
The system SHALL update the live badge in place while a visitor keeps the page open, without a reload, and SHALL show how old the displayed measurement is. The badge SHALL keep working as a static snapshot when the visitor has JavaScript disabled.

#### Scenario: Player joins while the page is open
- **WHEN** a visitor keeps the page open and a player joins a world
- **THEN** the badge changes to the new count on its own within the refresh interval

#### Scenario: Hidden tab
- **WHEN** the page is not visible to the visitor
- **THEN** the system stops refreshing until the page becomes visible again

#### Scenario: No JavaScript
- **WHEN** a visitor has JavaScript disabled
- **THEN** the card still shows the snapshot rendered on the server

#### Scenario: Silent to assistive technology
- **WHEN** the badge value changes while a screen reader is reading the page
- **THEN** the change is not announced as a new message

### Requirement: Reusable traffic component
The system SHALL provide the activity view as one reusable component that any page can mount for any world group, showing the current level and the typical band for the same weekday and hour, and the component SHALL keep its behavior and states identical wherever it is mounted.

#### Scenario: Mounted outside the server section
- **WHEN** a page mounts the component for a world group without the server cards
- **THEN** the component renders the same levels, band, and states as it does on the home page

#### Scenario: Mounted more than once on one page
- **WHEN** a page mounts the component for two world groups
- **THEN** each mount refreshes and renders its own data without interfering with the other

#### Scenario: No baseline configured
- **WHEN** the component is mounted for a group with no declared or observed baseline
- **THEN** it renders the current level without a band instead of failing

### Requirement: Traffic component states
The system SHALL render the traffic component in exactly one of its defined states — current, quiet, no data, unreachable, stale, or unconfigured — and SHALL describe each non-measurement state as missing information rather than as an empty world, in Spanish and with a next step.

#### Scenario: Measured quiet hour
- **WHEN** the group has good coverage and its current occupancy is zero
- **THEN** the component says the worlds are quiet now, as a measurement, not as missing data

#### Scenario: Not measured
- **WHEN** the coverage for the hours being shown is below the configured threshold
- **THEN** the component says it has no data for those hours and does not draw the curve down to zero

#### Scenario: Cannot be reached
- **WHEN** the newest measurement for the group is an unreachable probe
- **THEN** the component shows the same "Sin respuesta" wording used on the server cards

#### Scenario: Nothing configured
- **WHEN** no world with an address is configured
- **THEN** the component is not rendered at all and the surrounding page is unchanged

#### Scenario: Stale measurement
- **WHEN** the newest measurement is older than the freshness limit
- **THEN** the component shows the value with its age and says it may be behind

### Requirement: Presence never names a player
The system SHALL present activity as counts and levels only: no player name, no player head or skin image, and no request to a third-party avatar or skin service from any page.

#### Scenario: Activity rendered for a busy world
- **WHEN** four players are inside a world
- **THEN** the page shows the level and count only, with no identity of any player

#### Scenario: Head or skin image considered
- **WHEN** a page needs an avatar for a player
- **THEN** the system shows a neutral placeholder rather than fetching an identity-bearing image
