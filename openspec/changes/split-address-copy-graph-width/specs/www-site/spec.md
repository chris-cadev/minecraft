# Spec Delta

## MODIFIED Requirements

### Requirement: Server list grouped by world
The system SHALL render each configured world and its transport addresses in one flat list, grouped by world with a heading and separation by proximity and common region instead of tabs, so every configured address is visible without interaction. The copy buttons stay progressive enhancement over manual text selection, and the reference empty-state tone applies when no servers are configured.

#### Scenario: All addresses visible without interaction
- **WHEN** two worlds are configured, each with a Java and a Bedrock address
- **THEN** the page shows four address rows under two world headings, with nothing hidden behind a control

#### Scenario: Copy button copies the address
- **WHEN** a visitor activates a copy button on a row
- **THEN** the system copies exactly the labeled field the button belongs to (the host, or the port number alone) and confirms visually; no button copies a `host:puerto` composite

#### Scenario: Copy IP button copies only the host
- **WHEN** a visitor activates the IP copy button on a row
- **THEN** the clipboard receives only the host, with no scheme, path or port

#### Scenario: Copy port button copies only the port
- **WHEN** a visitor activates the port copy button on a row
- **THEN** the clipboard receives only the port number, ready to paste into a port field

#### Scenario: Port stays explicit even at default
- **WHEN** a configured world uses the edition's default port
- **THEN** the row still shows the port as its own labeled, copyable value

#### Scenario: World headings keep the hierarchy
- **WHEN** an assistive technology parses the servers section
- **THEN** each world is announced as a heading one level below the section heading, in configured order

#### Scenario: Empty server configuration
- **WHEN** no servers are configured at runtime
- **THEN** the system shows the Spanish empty-state message in place of the list

#### Scenario: Narrow viewport
- **WHEN** the section is viewed at 390px width
- **THEN** the longest host or port value wraps or shrinks inside its row and the page shows no horizontal overflow

## ADDED Requirements

### Requirement: Activity graph fills its world block
In the worlds section, the activity graph panel SHALL span the full width of its world block at every viewport, matching the width of the address rows below it, and SHALL NOT be capped to a fixed character-based width.

#### Scenario: Desktop fills the block
- **WHEN** the worlds section is viewed at desktop width
- **THEN** the graph panel spans the same width as the world block's address rows instead of stopping at a fixed measure

#### Scenario: Narrow viewport keeps its layout
- **WHEN** the section is viewed at 390px width
- **THEN** the graph panel fills the row width, the numbers stack below the curve at narrow widths, and the page shows no horizontal overflow
