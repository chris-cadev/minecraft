# Spec Delta

## Purpose

Página secundaria única que concentra los caminos alternos para entrar (launchers gratuitos, Java solo-si-pide y errores de entrada), enlazable por anchors directos desde el landing sin contaminar el happy path oficial.

## ADDED Requirements

### Requirement: Ayuda page with direct anchors
The system SHALL expose a single secondary page at `/ayuda` with three anchors (`#launchers-gratis`, `#java`, `#errores`) covering free launchers, Java-on-request, and entry errors.

#### Scenario: Direct anchor link lands on the right section
- **WHEN** a visitor opens `/ayuda#java`
- **THEN** the system shows the Java-only-if-asked block without requiring navigation through the landing

#### Scenario: Page works without JavaScript
- **WHEN** a visitor opens any `/ayuda` anchor with JavaScript disabled
- **THEN** the system renders the same three sections as static content with working anchor jumps

### Requirement: Moved side-path content parity
The system SHALL render on `/ayuda` the content removed from the landing: free-launcher options with download links, the Temurin Java steps, and the whitelist-error troubleshooting, preserving the Spanish tone.

#### Scenario: Free launchers reachable from help page
- **WHEN** a visitor opens `/ayuda#launchers-gratis`
- **THEN** the system lists the free-launcher options with their links and the same nick/version guidance as the tutorial

#### Scenario: Errors section keeps troubleshooting
- **WHEN** a visitor opens `/ayuda#errores`
- **THEN** the system shows the whitelist-error steps (exact nick, version, screenshot in Discord) moved from step 3D

### Requirement: Landing links into help anchors
The system SHALL link from the landing happy path to each help anchor: step 1 to `#launchers-gratis`, the Java note to `#java`, and step 3C to `#errores`.

#### Scenario: Stuck visitor jumps to errors
- **WHEN** a visitor activates the error link at the end of step 3C
- **THEN** the system navigates to `/ayuda#errores`
