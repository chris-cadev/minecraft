# Spec Delta

## Purpose

Public Spanish-language website that teaches players how to download Minecraft, connect to our servers, and discover all available servers in one place.

## ADDED Requirements

### Requirement: Spanish informational pages
The system SHALL serve public pages fully in Spanish covering how to download Minecraft (Java Edition), how to connect to a server, and basic server info/rules.

#### Scenario: Player reads download guide
- **WHEN** a visitor opens the download guide page
- **THEN** the system shows step-by-step Java Edition download instructions in Spanish with no login required

#### Scenario: Player reads connect guide
- **WHEN** a visitor opens the connect guide page
- **THEN** the system shows how to add the server address in Multiplayer and join, in Spanish

### Requirement: Env-driven multi-server list
The system SHALL render the server list (name, address/host+port, version, status description) from environment configuration rather than hardcoded values, supporting zero, one, or many servers.

#### Scenario: Multiple servers configured
- **WHEN** the runtime env defines two or more servers
- **THEN** the system lists every server with its name and connection address

#### Scenario: No servers configured
- **WHEN** the runtime env defines zero servers
- **THEN** the system shows an empty-state message in Spanish instead of an empty list or an error

### Requirement: Static public site behavior
The public informational pages and server list SHALL be readable without authentication and render usable HTML with JavaScript disabled for core content.

#### Scenario: Anonymous access
- **WHEN** an unauthenticated visitor opens any public page
- **THEN** the system returns the page content without redirecting to login

#### Scenario: No-JS core content
- **WHEN** a visitor loads a public page with JavaScript disabled
- **THEN** the system still shows the guide text and server list entries
