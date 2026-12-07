# Tasks

## 1. Catálogo y embed

- [x] 1.1 Completar `www/src/lib/videos.ts` (ya iniciado con `random-teleport` → `8TmdAAy27d0`; agregar `capturando-vacas` → `Or7F8pXlktk` primero, newest-first) con helpers `videoUrl`/`videoThumb` y verificar con `npm test` que nada existente se rompe.
- [x] 1.2 Crear `www/src/components/VideoYoutube.astro` (facade: thumbnail + botón `Ver <título>`, JS crea iframe `youtube-nocookie` con autoplay; sin JS solo enlace) y verificar en `npm run dev` que el clic carga el iframe y sin JS queda el enlace.
- [x] 1.3 Crear `www/src/components/VideosTeaser.astro` (sección `#videos`, último video + enlace a `/videos`) con estilos `guias.css` y verificar visual en portada.

## 2. Página y navegación

- [x] 2.1 Crear `www/src/pages/videos.astro` (portada + lista scrolleable desde `VIDEOS`, cada artículo con `VideoYoutube`, enlace de vuelta a `/`) y verificar que `/videos` devuelve 200 con 2 artículos.
- [x] 2.2 Cablear `VideosTeaser` en `www/src/pages/index.astro` tras `Tutorial`, sumar enlace `Videos` en `Header.astro` y atajos móvil en `Hero.astro`, y verificar anclas `#videos` y `/videos` navegan sin recarga rota.
- [x] 2.3 Actualizar `www/README.md` (mapa referencia→Astro: fila videos) y verificar que el mapa menciona teaser + página + catálogo.

## 3. Verificación final

- [x] 3.1 Correr `npm test` y `npm run test:ui` (o al menos build `npm run build`) desde `www/` y verificar cero fallos; registrar resultado en el change.
