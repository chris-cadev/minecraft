# Proposal

## Why

La whitelist valida solo el nombre. Si alguien adivina un nick dentro, entra sin segunda verificación. Necesitamos una capa de password (`/register` + `/login`) con el jugador inmovilizado hasta autenticarse.

## What Changes

- Fase 1 (este change): password uniforme para todos los jugadores Java y Bedrock (`/register` + `/login`), sin distinción premium/no-premium ni bypass por Xbox.
  - Jugador no autenticado: sin movimiento, sin daño, sin chat, sin comandos (salvo `/login` `/register`), sin inventario visible.
  - Timeout de login/registro ampliado a 60-90s (móvil/Bedrock).
  - `ForceSingleSession: true` (el online no es pateado por el segundo), `passwordHash: BCRYPT`, `ProtectInventoryBeforeLogIn: true`, captcha + tempban por nombre.
  - Sesiones y límites por IP desactivados en fase 1 (sin IP real detrás de playit no son fiables).
  - Pin de jars AuthMe en `deploy.sh` para survival + creative, con preservación del `.db`/SQLite en deploys world-safe.
  - Whitelist sigue ON como primer filtro, sin cambios de comportamiento.
- Fase 2 (documentada, NO prioritaria): IP real Java vía PROXY v2 (dashboard playit + `proxies.proxy-protocol: true` en `paper-global.yml`) para habilitar sesiones cómodas y tempban por IP solo en Java. Bedrock NetherNet queda en `None` sin IP real. No se implementa ahora.

## Capabilities

### New Capabilities

- `login-auth`: autenticación por password para jugadores (registro, login, estado limbo, sesiones futuras, recuperación por admin).

### Modified Capabilities

- Ninguna. `whitelist` y `whitelist-sqlite` no cambian requisitos.

## Impact

- `server/scripts/deploy.sh` + `server/plugins/` (AuthMe 6.0.1-Paper pin, `floodgate.jar`/`geyser.jar` intactos).
- `server/scripts/run.sh` futuro (solo fase 2: `paper-global.yml`).
- Ambas instancias: survival (`25565`) y creative (`25566`).
- Docs: runbook de recuperación (`/authme changepassword`, `/unregister`).
- Sin breaking change para jugadores existentes salvo el primer `/register`.
