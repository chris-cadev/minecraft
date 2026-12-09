# www-bonito Specification

## Purpose

Página opcional para jugadores de Java que quieren un Minecraft bonito con Prism, sin estorbar a quien solo quiere entrar al server.

## Requirements

### Requirement: Bonito page outside the critical flow
The system SHALL expose a public page at `/bonito` as optional depth outside the Tutorial critical path, with its own heading, back-link to the guide, and no required step added to entering.

#### Scenario: Visitor opens bonito directly
- **WHEN** a visitor opens `/bonito`
- **THEN** the system shows what it is, who it is for (Java only), requirements, download, import steps, credits and optional notice with a back-link to `/`

#### Scenario: Critical flow stays intact
- **WHEN** a visitor follows Tutorial Paso 0-4 to enter
- **THEN** the system never requires visiting `/bonito` to complete whitelist or enter the server

### Requirement: External Prism download with type and size
The system SHALL link the Prism instance as an external GitHub Release download labeled with file type and approximate size, never committed under `www/public/`.

#### Scenario: Download link is explicit
- **WHEN** a visitor reads the download block on `/bonito`
- **THEN** the system shows a link labeled with `.zip` and size (e.g. `Descargar instancia Prism (.zip, ~80 MB)`) pointing to the release

#### Scenario: Repo payload stays within budget
- **WHEN** the change is committed
- **THEN** no instance `.zip`, mods, shaders or resource packs are added under `www/public/`

### Requirement: Three-step Prism import guide
The system SHALL document importing the `.zip` into Prism Launcher in three steps plus shader activation, with the expected server names visible after import.

#### Scenario: Import and see Otro Server entries
- **WHEN** a visitor follows the import steps and opens Multijugador
- **THEN** they see `Otro Server · Supervivencia` and `Otro Server · Creativo` entries ready to double-click

#### Scenario: Shader activation documented
- **WHEN** a visitor finishes importing
- **THEN** the page explains how to pick a bundled shader (e.g. BSL, Complementary, MakeUp-UltraFast) and how to go back to vanilla if performance drops

### Requirement: Instance hygiene with public addresses only
The system SHALL ship the exported instance without LAN entries, private IPs, caches, logs or personal files, and with `servers.dat` preconfigured to the public Playit Java addresses.

#### Scenario: No LAN leftovers in the zip
- **WHEN** the exported `.zip` is inspected
- **THEN** it contains no `192.168.x` addresses, no `LAN SMP/CMP` names, no `Distant_Horizons_server_data/LAN*`, logs, cache or `usercache.json`

#### Scenario: Public Java servers preconfigured
- **WHEN** the instance is imported
- **THEN** `servers.dat` holds `Otro Server · Supervivencia` at `stallion-hard.tun.ply.gg:25565` and `Otro Server · Creativo` at `stallion-weeks.tun.ply.gg:25565`

### Requirement: Credits and optional no-support notice
The system SHALL list bundled mods, shaders and resource packs with their authors and state the pack is optional, as-is, with fallback to the normal guide on failure.

#### Scenario: Credits visible
- **WHEN** a visitor reads `/bonito`
- **THEN** the system lists Sodium, Iris, Distant Horizons, Lithium, FerriteCore, EntityCulling, Faithful 32x, FreshAnimations and bundled shaders with credit

#### Scenario: Failure falls back to normal guide
- **WHEN** the import or shaders fail on a visitor machine
- **THEN** the page tells them to keep playing with the normal Tutorial path and ask on Discord with a screenshot
