# Proposal

## Why

Se acerca el estreno del primer episodio en Twitch y el sitio no tiene dónde verlo: hoy la única salida a Twitch (si la hay) es un enlace externo. Queremos una entrada visible en el landing y una página dedicada con player y chat embebidos, sin fechas quemadas en el contenido (la sección es genérica: en vivo / fuera de línea).

## What Changes

- Nueva sección de directo en el landing (`index.astro`) con botón que lleva a la página del stream, con el mismo sistema visual de la referencia (tokens, tarjetas, botones).
- Nueva página `/directo` con el player de Twitch embebido más el chat, y estado fuera de línea en español cuando no hay transmisión.
- Canal de Twitch configurable por entorno en runtime (`TWITCH_CHANNEL`), al estilo de `SERVERS_JSON`: sin canal configurado la sección no se muestra (fail-closed visual, la página sigue 200).
- Fallback sin JS: enlace directo a `twitch.tv/<canal>`.

## Capabilities

### New Capabilities

- `www-stream`: embed del directo de Twitch en el sitio público (entrada en landing, página dedicada con player + chat, canal por entorno, estado fuera de línea).

### Modified Capabilities

(none — no cambia el comportamiento de `www-site`, `www-whitelist` ni otras capacidades; solo añade superficie nueva)

## Impact

- Affected: `www/src/pages/index.astro`, nueva `www/src/pages/directo.astro`, nuevo componente de embed (p. ej. `StreamEmbed.astro`), `www/src/lib/` para leer `TWITCH_CHANNEL`, `www/README.md` + `.env.example`, estilos por componente con los tokens existentes.
- Systems: Twitch embed (iframes `player.twitch.tv` / `www.twitch.tv/embed/.../chat`); sin backend nuevo, sin cambios en SQLite ni en el deploy.
