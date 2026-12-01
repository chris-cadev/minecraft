# Proposal

## Why

El tutorial de `www/` tiene 7 huecos con caja punteada (`1B, 1C, 1D, 3A, 3B, 3C, 3D`) porque el change anterior solo pudo capturar páginas web. La banda ya aportó 5 PNG en el root del repo: 2 resultaron idénticos a los del Paso 4 y 3 cubren el Paso 3 (menú Multijugador, Añadir servidor, pegar dirección). Usarlos ahora completa visualmente el Paso 3 sin fabricar imágenes.

## What Changes

- Copiar los 3 PNG nuevos de root a `www/public/capturas/` con nombres `paso3-*.png` (originales en root se conservan como respaldo, por decisión del usuario).
- Sustituir en `Tutorial.astro` los placeholders `Foto 3A · Menú`, `Foto 3B · Añadir` y `Foto 3C · Dirección` por `<img>` reales con `alt` en español, `loading="lazy"` y `width`/`height` intrínsecos (2534×1384), siguiendo el patrón de Paso 1/Paso 4.
- Sanitizar la imagen 3C antes de publicarla: recortar la notificación de SO ("Screenshot saved…") y tapar la dirección real `stallion-hard.tun.ply.gg` (se muestra una dirección de ejemplo o difuminado; el tutorial dice que la dirección real llega por privado/Discord).
- Mantener los placeholders `Foto 1B, 1C, 1D` (launcher/nick) y `Foto 3D` (entrar) con su `.captura-marco` y leyenda "Aquí irá foto…" hasta tener fotos reales.
- Actualizar el comentario de cabecera de `www/scripts/capturas.mjs` para documentar qué huecos son manuales (Paso 3) y cuáles siguen pendientes.

## Capabilities

### New Capabilities

<!-- Ninguna: se reutiliza la capacidad existente del sitio. -->

### Modified Capabilities

- `www-site`: el Paso 3 del tutorial muestra capturas reales en 3A/3B/3C en vez de cajas punteadas; 1B/1C/1D/3D siguen como placeholders explícitos.

## Impact

- Afecta `www/src/components/Tutorial.astro`, `www/public/capturas/` (3 PNG nuevos ≈ 9 MB) y el comentario de `www/scripts/capturas.mjs`.
- Sin cambios de APIs, endpoints ni validaciones; sin ruptura de estilos (reutiliza `.captura` / `figcaption`).
- Riesgo principal: peso de página (+9 MB si se sirven verbatim) y dato sensible en 3C si no se sanitiza — ambos se abordan en el diseño.
