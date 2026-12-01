# Spec Delta

## REMOVED Requirements

### Requirement: Server list with reference card design
**Reason**: El patrón de una pestaña por backend queda reemplazado a propósito: con las pestañas solo la mitad de las direcciones configuradas es visible sin interactuar, no se pueden comparar los mundos en un vistazo, y el CSS del patrón está limitado a 6 paneles. La desviación del diseño de referencia queda documentada en design.md (D1).
**Migration**: Los mismos comportamientos los cubre el requisito añadido `Server list grouped by world`, junto con `Status badge per transport address` y `Activity summary once per world`. El escenario `Copy button copies the address` se traslada literal; `Empty server configuration` se traslada al nuevo requisito; `Configured servers render as tabs` se elimina porque el control desaparece.

## ADDED Requirements

### Requirement: Server list grouped by world
The system SHALL render each configured world and its transport addresses in one flat list, grouped by world with a heading and separation by proximity and common region instead of tabs, so every configured address is visible without interaction. The copy button stays progressive enhancement over manual text selection, and the reference empty-state tone applies when no servers are configured.

#### Scenario: All addresses visible without interaction
- **WHEN** two worlds are configured, each with a Java and a Bedrock address
- **THEN** the page shows four address rows under two world headings, with nothing hidden behind a control

#### Scenario: Copy button copies the address
- **WHEN** a visitor activates Copiar on an address
- **THEN** the system copies the address to the clipboard and confirms visually

#### Scenario: World headings keep the hierarchy
- **WHEN** an assistive technology parses the servers section
- **THEN** each world is announced as a heading one level below the section heading, in configured order

#### Scenario: Empty server configuration
- **WHEN** no servers are configured at runtime
- **THEN** the system shows the Spanish empty-state message in place of the list

#### Scenario: Narrow viewport
- **WHEN** the section is viewed at 390px width
- **THEN** the longest address wraps or shrinks inside its row and the page shows no horizontal overflow

### Requirement: Status badge per transport address
The system SHALL show one live status badge per address row rather than one per world, because two transports of the same world can differ (Bedrock over NetherNet may answer without player counts), and SHALL show no status badge for an entry that has no address to test ("IP por mensaje privado").

#### Scenario: Java answers with counts and Bedrock answers without
- **WHEN** a world's Java address reports 3/20 and its Bedrock address answers without counts
- **THEN** the Java row shows "En línea · 3/20" and the Bedrock row shows "En línea" with no counts

#### Scenario: Private-IP entry has no badge
- **WHEN** a configured entry has no host and displays "IP por mensaje privado"
- **THEN** that row shows no status badge at all, and no "Sin respuesta" claim about a server that was never probed

#### Scenario: Transport rows of one world stay together
- **WHEN** a visitor reads a world group with two transports
- **THEN** the two rows appear adjacent under that world's heading, never separated by rows of another world

### Requirement: Activity summary once per world
The system SHALL present the world's activity level and typical-band summary once, in the world heading area, and SHALL NOT repeat it per transport address row.

#### Scenario: Two transports, one activity line
- **WHEN** a world group is rendered with a Java row and a Bedrock row
- **THEN** the level and the "suele estar…" line appear once for the world, and neither address row repeats them

#### Scenario: No activity data for the world
- **WHEN** a world has no measured activity yet
- **THEN** the heading area shows the quiet no-data state once and the address rows still render normally

### Requirement: Heading counts worlds not addresses
The system SHALL count worlds, i.e. distinct grouped backends, when it states how many worlds the group has.

#### Scenario: Two worlds with two transports each
- **WHEN** four configured address entries collapse into two backends
- **THEN** the section heading says two worlds, not four

#### Scenario: A world with a single transport
- **WHEN** a configured world declares only a Java address
- **THEN** it counts as one world and shows one address row

### Requirement: Connection details live in one section
The system SHALL render each configured address exactly once per page, inside the worlds section that also carries the activity graphs. The separate quick-entry section SHALL NOT exist as a second list: its unique content (the announced version and the `/register` reminder) moves into the worlds section, and the `entrada-rapida` anchor SHALL keep resolving so a link already shared outside the site still lands somewhere.

#### Scenario: One address list on the page
- **WHEN** two worlds with two transports each are configured
- **THEN** the four addresses appear once, in the worlds section, and nowhere else on the page

#### Scenario: Quick-entry content survives the merge
- **WHEN** a returning friend opens the landing looking for the fast path
- **THEN** the worlds section shows, together, the announced version, each world's addresses and the `/register` reminder, without needing to read the guide

#### Scenario: Old anchor still resolves
- **WHEN** a visitor arrives through a link to `#entrada-rapida`
- **THEN** the browser lands on the merged connection block and no dead fragment is left behind

#### Scenario: A section is not replaced by an empty shell
- **WHEN** the quick-entry section is removed
- **THEN** no orphan heading, empty container, duplicate copy-button handler, or nav link pointing at it remains in the page
