# Proposal

## Why

Compartir la invitación de Discord hoy exige copiar una URL larga de `discord.gg`. Un atajo memorable `/discord` en la www permite decirlo de voz, rotarlo sin tocar código y medir su uso en el futuro.

## What Changes

- Nueva ruta pública `GET /discord` en la www que responde con redirección directa (302) al enlace real de invitación.
- Nueva variable de entorno `DISCORD_INVITE_URL` como única fuente del enlace de invitación (sin hardcodear la URL en el código tras el cambio).
- La sección Discord de la portada y sus botones pasan a usar el enlace de entorno (vía `/discord` interno o la URL directa, a decidir en diseño) en lugar de la URL hardcodeada actual (`https://discord.gg/wZdH3Vye4n`).
- Documentación y cableado del entorno: `.env.example`, `www/docker-compose.yml` (servicio `www`) y comentarios de `docker-compose.labserv001.yml` / README donde aplique.

## Capabilities

### New Capabilities

- `www-discord-redirect`: atajo público `/discord` que redirige al enlace de invitación configurado por entorno.

### Modified Capabilities

- `www-site`: el enlace de invitación de la sección Discord deja de estar hardcodeado y pasa a leerse de `DISCORD_INVITE_URL` (cambio de REQUIREMENT, no solo implementación).

## Impact

- Código: `www/src/pages/discord.ts` (nuevo endpoint), `www/src/components/Discord.astro` (botón de invitación), config de entorno (`www/docker-compose.yml`, `.env.example`).
- Sin cambios en whitelist, admin, applier ni túneles.
- Riesgo bajo: la ruta `/discord` no colisiona con la sección `/#discord` de la portada (URLs distintas); si la variable queda vacía el endpoint debe degradar con un error claro en español en vez de redirigir a un destino roto.
