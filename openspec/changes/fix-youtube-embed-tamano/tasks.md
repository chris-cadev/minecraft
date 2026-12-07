# Tasks

## 1. Hoja global reusable + migración

- [x] 1.1 Crear `www/src/styles/embeds.css` (global, con cabecera que explique la restricción: Astro no propaga `data-astro-cid` a nodos creados por script) con las reglas dinámicas de `.video-youtube` (caja 16/9 + `iframe{width:100%;height:100%}`) y las de `.video-caja`/`.video-control` migradas desde `VideoPlayer.astro`, importarla una vez en `Base.astro`, y verificar con `npm run build` que compila sin errores.
- [x] 1.2 Recortar `www/src/components/VideoYoutube.astro` y `www/src/components/VideoPlayer.astro` para que lo dinámico viva solo en `embeds.css` (en cada `.astro` queda solo lo estático), y verificar en `npm run dev` que fachadas, badges y anillos de foco se ven igual que antes.

## 2. Regresión del tamaño

- [x] 2.1 Agregar a la suite de videos (o nueva `test/video-youtube.test.mjs` con el arnés `test/fixtures.mjs`) la aserción reusable: tras clic real, `iframe.getBoundingClientRect()` == caja 16/9 (±2px por el borde), y verificar con `npm run test:ui` en Chromium que pasa.
- [x] 2.2 Correr `npm test` + `npm run test:ui:video` (suite existente de `VideoPlayer`) y verificar cero fallos tras la migración de sus reglas a `embeds.css`.

## 3. Cierre

- [x] 3.1 Documentar la regla en `www/README.md` (todo estilo de nodos creados por script vive en `embeds.css`, nunca en `<style>` con alcance) y verificar que el párrafo existe junto a la sección de pruebas UI.
