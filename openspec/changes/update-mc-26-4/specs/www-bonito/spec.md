# Spec Delta

## ADDED Requirements

### Requirement: El pack publicado coincide con la versión anunciada
The system SHALL publish the Prism instance built for the same Minecraft version the guide announces as current stable; a pack targeting another version SHALL NOT be offered as ready-to-play without stating its version mismatch.

#### Scenario: Pack reconstruido con el anuncio
- **WHEN** la guía anuncia una versión estable nueva
- **THEN** el `.zip` se reconstruye y republica para esa versión (release tag nuevo) junto con el anuncio, y `/bonito` enlaza el release nuevo

#### Scenario: El pack importado conecta
- **WHEN** un visitante importa el pack publicado y entra con él
- **THEN** la versión del cliente coincide con la del server y las entradas `Otro Server · Supervivencia` / `Otro Server · Creativo` conectan

#### Scenario: Pack desfasado se señala en vez de fingir que funciona
- **WHEN** el pack publicado aún no se reconstruye para la versión anunciada
- **THEN** la página indica para qué versión fue armado el pack y que no conecta hasta reconstruirlo, con la guía normal como camino alterno
