# Proposal

## Why

El chat nativo de Twitch no se puede moderar desde nuestro sitio ni reutilizar con nuestro diseño: queremos elegir qué mensajes se destacan en la página y ofrecer una vista del chat para OBS con la estética del landing, curada por moderadores.

## What Changes

- Ingesta del chat de Twitch en el servidor (WebSocket ligero, sin dependencias nuevas) guardando mensajes en SQLite.
- Nueva página bajo `/admin/` (tras el Basic Auth existente) que lista mensajes recientes y permite aprobar/destacar u ocultar lo que se muestra en la página.
- Feed público de mensajes destacados para la página del directo.
- Endpoint overlay para OBS (`/overlay/chat` con token por entorno `OVERLAY_TOKEN`) que renderiza el chat curado con el diseño del sitio, pensado como browser source.

## Capabilities

### New Capabilities

- `www-chat-moderation`: ingesta del chat de Twitch a SQLite y curación desde el panel admin (aprobar/destacar/ocultar) con feed público de destacados.
- `www-obs-overlay`: endpoint con token para embeber el chat curado en OBS, con la estética del sitio.

### Modified Capabilities

(none — `www-whitelist` y el flujo de approve/retry no cambian; la nueva tabla y rutas son aditivas)

## Impact

- Affected: `www/src/lib/db.ts` (nueva tabla `chat_messages`), ingesta WS en servidor, nuevas rutas `api/chat/*`, nueva `www/src/pages/admin/chat.astro`, feed de destacados, nueva `www/src/pages/overlay/chat.astro`, `www/README.md` + `.env.example` (`TWITCH_CHANNEL` reuse, `OVERLAY_TOKEN` nuevo).
- Systems: Twitch IRC-over-WebSocket (solo lectura, usuario anónimo); SQLite existente (`whitelist-data`); OBS como browser source; sin cambios en PaperMC ni túneles.
