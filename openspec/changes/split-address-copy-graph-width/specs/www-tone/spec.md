# Spec Delta

## MODIFIED Requirements

### Requirement: Inclusividad y spanglish acotado

The system SHALL alternar `banda` y `nick` (neutros) con `compa, carnal, morro/morra` y reservar spanglish funcional (`guachar, raite, parquear`) para ejemplos, no para instrucciones críticas.

#### Scenario: Crew neutra por defecto
- **WHEN** un visitante lee Hero, Discord o confirmación de acceso
- **THEN** ve `banda` o `nick` como forma grupal y no solo masculinos (`compas, morros`) en todos los encabezados

#### Scenario: Dirección exacta sin slang
- **WHEN** un visitante copia la IP o el puerto por separado o elige versión
- **THEN** la instrucción usa verbo literal (`copia tal cual, elige`) y no `guacha, ponte trucha` como verbo principal
