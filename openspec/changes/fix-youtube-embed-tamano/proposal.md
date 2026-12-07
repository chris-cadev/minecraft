# Proposal

## Why

Al picar play en los videos de `/videos` (y el teaser `#videos`), el iframe de YouTube aparece como cuadrito (~300×150) en vez de llenar el marco 16/9: el `<style>` con alcance de Astro de `VideoYoutube.astro` no alcanza al iframe que el script crea dinámicamente (sale sin el atributo `data-astro-cid`). El repo ya resolvió este mismo caso en `VideoPlayer.astro` con `is:global`.

## What Changes

- `www/src/components/VideoYoutube.astro`: los estilos del iframe y su caja pasan a `<style is:global>` (mismo patrón que `VideoPlayer.astro`), para que cubran al iframe inyectado por JS. Sin cambio de markup ni de comportamiento sin-JS.
- Verificación con Chromium real (fachada → clic → el iframe mide lo mismo que la caja 16/9) + `npm test` + `npm run build`.

## Capabilities

### New Capabilities

- Ninguna.

### Modified Capabilities

- `www-videos`: el requisito del embed con mejora progresiva gana el caso de tamaño (el iframe tras el clic llena el marco 16/9). Nota: la base `www-videos` vive en el change hermano `add-videos-seccion` (aún sin archivar); este delta solo suma el requisito de tamaño y asume que aquel se archiva primero o se fusiona al archivar.

## Impact

- Solo `www/src/components/VideoYoutube.astro` (CSS) + delta de spec + tareas de verificación. Sin cambios de catálogo, rutas, env ni deploy especial (el deploy estándar `www:build/push/deploy` lleva el fix).
- Riesgo: `is:global` ensancha el alcance del CSS — mitigado con selectores ya específicos (`.video-youtube ...`).
