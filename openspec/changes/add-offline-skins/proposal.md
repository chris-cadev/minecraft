# Proposal

## Why

Amigos con Minecraft no-premium (launcher offline) hoy no pueden entrar al server porque Paper corre en `online-mode=true` por defecto, y sin modo offline sus skins se ven como Steve. Se necesita abrir ambas instancias a no-premium manteniendo skins visibles y sin romper el login con password ya existente.

## What Changes

- Pasar ambas instancias (survival + creative) a `online-mode=false` gestionado por scripts (hoy `ONLINE_MODE=off` en `.env` se ignora).
- Agregar plugin base `SkinsRestorer` (SRTeam, v15.12.6 verificado con soporte 26.3) via `deploy.sh`, igual que `geyser.jar`/`authme.jar` — disponible en ambas instancias, no excluido por `GAMEPLAY_PLUGINS=false`.
- Restaurar skin premium por nick para jugadores offline y permitir `/skin set` solo a whitelisteados; Bedrock sigue con su skin via Geyser/Floodgate.
- Aceptar reset de mundo + reset de DB AuthMe en el corte (evita migracion de UUIDs premium-vs-offline).
- Documentar flujo jugador no-premium en `docs/PLAYER_ACCESS.md` y pins en `.env.example`.

**BREAKING**: Los UUIDs offline difieren de los premium — inventarios, LuckPerms, BlockProt y AuthMe previos se pierden con el reset. Jugadores premium existentes deben re-registrarse con `/register` tras el corte.

## Capabilities

### New Capabilities
- `offline-skins`: modo offline con skins restauradas en ambas instancias (online-mode gestionado, SkinsRestorer base, compat Bedrock, reset aceptado).

### Modified Capabilities
- Ninguna. `whitelist` y login AuthMe (`add-login-auth` en curso) no cambian sus REQUIREMENTS; solo se amplian los jugadores que llegan hasta ellos.

## Impact

- Afecta `server/scripts/run.sh` (forzar `online-mode`), `common.sh` (`REMOTE_RUN_ENV` + `SKINSRESTORER_VERSION`), `deploy.sh` (fetch + sync jar base), `.env.example`, `docs/PLAYER_ACCESS.md`.
- Dependencias nuevas: `SkinsRestorer.jar` ~8MB desde HangarCDN, cache de skins con salida a internet en labserv001.
- Sistemas: AuthMe (orden de login vs skin), Floodgate/Geyser (UUIDs `*` Bedrock), whitelist (sigue `true` siempre como anti-spoofing).
