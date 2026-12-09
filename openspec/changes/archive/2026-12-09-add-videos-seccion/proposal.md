# Proposal

## Why

El server ya publicó su primer tutorial en YouTube (`8TmdAAy27d0`, Random teleport con `/rtp`) pero `www/` no tiene dónde mostrarlo: la portada solo enlaza a Twitch y al demo WebM del Paso 0. Sin una base de videos, cada tutorial nuevo queda suelto en YouTube y no refuerza la guía de cómo entrar.

## What Changes

- Nuevo catálogo versionado de videos en `www/src/lib/videos.ts` (id, youtubeId, título, descripción). Inicial: `capturando-vacas` → `Or7F8pXlktk` (gameplay) y `random-teleport` → `8TmdAAy27d0` (tutorial `/rtp`), newest-first.
- Nuevo embed YouTube liviano (`VideoYoutube.astro`): fachada con thumbnail + botón que solo carga el iframe `youtube-nocookie` al clic; sin JS queda el enlace a YouTube.
- Nueva sección `#videos` en la portada (`VideosTeaser.astro`) con el video más reciente + enlace a la página completa.
- Nueva página `/videos` scrolleable con todos los videos del catálogo, mismo chrome (Header/Footer/Base) y estilo `guias.css`.
- Header suma enlace a Videos; atajos móvil del Hero también.

## Capabilities

### New Capabilities

- `www-videos`: catálogo de videos del canal, teaser en portada, página `/videos` scrolleable y embed YouTube con mejora progresiva.

### Modified Capabilities

- Ninguna: `www-site` no cambia requisitos existentes (la sección Videos es adición fuera de la paridad de referencia; no se toca FAQ/dialog ni demo del Paso 0).

## Impact

- Solo `www/`: `src/lib/videos.ts` (ya iniciado), 2 componentes nuevos, 1 página nueva, retoques en `index.astro`, `Header.astro`, `Hero.astro`.
- Sin cambios de BD, env, compose ni deploy. Sin tracking nuevo: el iframe de YouTube solo se crea tras clic del usuario.
- Riesgo principal: nomenclatura del primer video (en YouTube figura como tutorial de Random teleport, no como guía general de entrada) — se resuelve titulándolo como `/rtp` en el sitio.
