# rtp-sign Specification

## Purpose

Permite a los jugadores teletransportarse a una ubicación aleatoria desde el spawn con un click en un cartel, sin escribir comandos.

## Requirements

### Requirement: Cartel clicable ejecuta RTP del jugador
El sistema SHALL ofrecer una pareja de carteles en el spawn: uno superior narrativo y uno inferior que al hacer click ejecuta `/rtp` como el jugador que hizo click.

#### Scenario: Click exitoso
- **WHEN** un jugador con permiso de RTP hace click en el cartel inferior
- **THEN** el jugador es teletransportado por SimpleTP igual que si hubiera escrito `/rtp`

#### Scenario: Jugador sin permiso
- **WHEN** un jugador sin permiso de RTP hace click en el cartel
- **THEN** el sistema muestra el mensaje estándar de sin permiso y no teleporta

### Requirement: Cartel protegido contra edición
Los carteles SHALL estar protegidos para que jugadores normales no puedan romperlos ni modificar su comando.

#### Scenario: Intento de rotura
- **WHEN** un jugador sin bypass intenta romper cualquiera de los carteles
- **THEN** el bloque no se rompe

### Requirement: Texto legible en español
Los carteles SHALL mostrar texto en español que incita a la aventura: el superior narrativo y el inferior con indicación de click, con hover que anticipa la acción.

#### Scenario: Visualización
- **WHEN** un jugador mira los carteles
- **THEN** ve en el superior invitación a la aventura y en el inferior título RTP e indicación de click
