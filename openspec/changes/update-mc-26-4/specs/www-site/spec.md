# Spec Delta

## ADDED Requirements

### Requirement: Current stable version announced with bonito cross-link
The system SHALL announce 26.4 as the current stable version wherever the guide names a version, and expose one contextual cross-link to `/bonito` that never blocks entering.

#### Scenario: Version texts show the announced stable version
- **WHEN** a visitor reads the Tutorial summary, Paso 1, EntradaRapida, Hero or RulesFaq version line
- **THEN** the system names 26.4 as the last stable announced on Discord instead of 26.3

#### Scenario: Bonito link does not interrupt entering
- **WHEN** a visitor follows Tutorial Paso 1 to install and enter
- **THEN** the bonito reference appears as a single optional aside link (e.g. `¿Quieres que se vea bonito?`) and the install-choose-play steps complete without visiting `/bonito`

#### Scenario: Media budget preserved
- **WHEN** the teaser and page are added
- **THEN** no new committed video or image pushes demo media over the 6 MB budget, and the instance `.zip` stays out of the repo

## MODIFIED Requirements

### Requirement: Copy visible sin rayas comodín de IA
The system SHALL usar en todo el copy visible de `www/src` coma, punto, dos puntos o paréntesis en vez de la raya larga `—` o semirraya `–` como pausa genérica, y SHALL reservar `–` solo para rangos (`1–2 moderadores`) y `—` solo como placeholder de dato vacío en tablas admin.

#### Scenario: Títulos sin raya larga
- **WHEN** un visitante lee el `<title>` de cualquier página pública (`index`, `support`, `plugins`, `directo`, `404`, legales)
- **THEN** el título separa nombre y sitio con `·` o `|` (ej. `Cómo jugar con nosotros · Guía privada Minecraft`) y no contiene `—`

#### Scenario: Listas y estados sin raya pausa
- **WHEN** un visitante lee `Donar`, `PluginsTeaser`, `plugins.astro` o avisos de versión
- **THEN** cada ítem usa coma, punto o dos puntos (`Casas sin límite: /sethome, /home`) y no usa `—` como conector entre cláusulas

#### Scenario: Excepciones permitidas
- **WHEN** se revisa `www/src` con grep de `—` y `–`
- **THEN** solo quedan `–` en rangos (`1–2`, `3–16`) y `—` en celdas admin vacías (`s.motivo || '—'`), sin otro uso en copy visible

## REMOVED Requirements

### Requirement: Current stable announced as 26.3 with bonito cross-link
**Reason**: Los requisitos con la versión incrustada en el nombre se desfasan en cada migración; se reemplaza por uno con nombre estable.
**Migration**: Sustituido por `Current stable version announced with bonito cross-link`, mismo comportamiento apuntando a 26.4.
