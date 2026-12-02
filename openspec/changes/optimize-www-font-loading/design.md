# Design

## Context

Ver `proposal.md - Why` para motivación y `specs/www-asset-delivery/spec.md` para requisitos. Estado medido (Lighthouse 13.6.0, Chrome 159, preset desktop, cache vacío) y estado del código:

```
 /home page = 329 KiB, 27 requests
  +--------------------------------------------------------+
  | /fonts/inter-400-latin.woff2   48,767 B  }            |
  | /fonts/inter-600-latin.woff2   48,773 B  } 195 KiB    |
  | /fonts/inter-700-latin.woff2   48,765 B  } identical  |
  | /fonts/inter-800-latin.woff2   48,767 B  } bytes      |
  | /fonts/silkscreen-400-latin.woff2 8,906 B }            |
  | /fonts/silkscreen-700-latin.woff2 8,020 B }            |
  +--------------------------------------------------------+
     207 KiB de fuentes  =  63% de la página
```

- `www/public/fonts/inter-{400,600,700,800}-latin.woff2` comparten md5 `260c81a4759baf163c025001c4f27872`. `fontTools` confirma que cada archivo es **variable**: `fvar axes: [('wght', 100.0, 900.0)]`, `name: Inter Regular`, `OS/2 usWeightClass: 400`. Los dos Silkscreen sí son distintos (md5 differentes) y estáticos (`fvar: NONE`), 400 y 700 reales.
- `www/src/styles/tokens.css:8-49` declara 6 `@font-face`, cuatro de ellos estáticos (`font-weight: 400|600|700|800`) apuntando a los cuatro URLs idénticos. Todos con `font-display: swap`, sin `unicode-range` y sin overrides de métricas.
- Pilas de fallback: `--font-display:"Silkscreen","Courier New",Courier,monospace` y `--font-body:"Inter",system-ui,...` (`tokens.css:70-71`). Los pesos usados en CSS son 700 (23 ocurrencias), 800 (10), 400 (2) y 600 (3).
- `www/src/layouts/Base.astro:22-35` no emite ningún `preload`/`preconnect`; las fuentes solo se descubren tras parsear las dos hojas de estilo.
- `www/public/logo.png` = PNG 480×432, 14,247 B, consumido en hueco de 32×32 por `Header.astro:10`, `admin/index.astro:56` y `admin/chat.astro:32`, con `image-rendering: pixelated` (`Header.astro:32`, `admin.css:36`) y `alt="" aria-hidden="true"` (decorativo).
- CLS desktop 0.156: `cls-culprits-insight` atribuye 0.1444 a `main > section#empezar > div.contenedor > div.arte` por `silkscreen-700` + `inter-700`, 0.0113 al mismo nodo por `inter-400`, y ~0.0001 al `nav.nav`. Mobile = 0.01 porque bajo 960px `heroe-reticula` colapsa a una columna y el corrimiento queda fuera del viewport.
- Precedente del repo: `scripts/comprime-capturas.mjs` documenta el comando de conversión inline y fija puertas duras (≤500 KB por archivo, ≤2 MB total) que fallan con código ≠ 0. `www-site` ya tiene un requisito de presupuesto ("Demo media payload budget"). `package.json` enumera los archivos de test explícitamente en `npm test`.
- Restricción que no se puede romper: `www-site` → "Visual parity with the reference design" exige "Silkscreen display + Inter body type".

## Goals / Non-Goals

**Goals:**
- Bajar las fuentes del camino crítico de 207 KiB a ~64 KiB sin cambiar una sola línea de diseño ni de copy.
- Dejar CLS desktop ≤ 0.1, medido con la misma herramienta que generó el número rojo.
- Que la duplicación no pueda reaparecer: puerta automatizada, no buena intención.
- Que el archivo entregado sea reproducible desde el original, como con las capturas.

**Non-Goals:**
- No tocar el TTL de caché de `public/*` (los 4 h de Cloudflare sobre `/fonts`, `/capturas`, `/videos`, `/logo.png`): es decisión de infra del zone, no de este change. Ver Open Questions.
- No cambiar los posters JPEG de los vídeos (`demo-*.jpg`, 38 + 30 KiB) ni los `.webp` de `capturas/`, que ya pasan sus puertas.
- No desactivar `static.cloudflareinsights.com/beacon.min.js` (10.5 KiB de "legacy JS": es Web Analytics del zone, ajeno al repo).
- No inline-ar el CSS ni fusionar las dos hojas render-blocking (7.3 KiB comprimido, FCP ya en 0.4 s).
- No tocar `Hero.astro` ni su maquetación: el shift se ataca desde la carga de fuentes, no moviendo el contenido que el grupo aprobó.

## Decisions

1. **Un archivo Inter variable declarado con rango de peso, no cuatro instancias estáticas.** Se borran tres archivos y `tokens.css` pasa de cuatro bloques Inter a uno con `font-weight: 100 900`. El renderizado es idéntico: hoy el navegador ya resuelve `font-weight: 700` aplicando el eje `wght` del archivo variable (por eso nadie vio el problema), y la declaración por rango hace lo mismo explícitamente. Alternativa descartada: generar instancias estáticas reales por peso con `fonttools.varLib.instancer` — cuatro archivos de ~30 KiB = ~120 KiB, tres veces peor que un variable de 48 KiB, y los glyphs dejarían de interpolarse. Alternativa descartada: dejar los cuatro `@font-face` apuntando a la misma URL — dedupe en el navegador, pero deja los cuatro archivos en el repo y en la imagen Docker y no garantiza que ningún proxy/CDN los fusiones. El rango de pesos es lo que el spec pide ("one file per family").

2. **Renombrar a `inter-latin.woff2`, sin peso en el nombre.** El nombre con peso incrustado (`inter-700-latin.woff2`) fue exactamente lo que invitó a declarar cuatro caras. Los Silkscreen conservan `silkscreen-400` y `silkscreen-700`: son dos archivos distintos, estáticos, cada uno necesario. Ruta bajo `public/fonts/` sin hash (ver Decisión 7 sobre el staleness).

3. **Conservar `font-display: swap` y agregar `preload`, en lugar de `optional`.** Se precargan las dos caras que pintan en el primer pliegue — `inter-latin.woff2` y `silkscreen-700-latin.woff2` — con `rel="preload" as="font" type="font/woff2" crossorigin`, colocadas en `Base.astro` **antes** de que el navegador descubra las hojas de estilo. Alternativa descartada: `font-display: optional`, que es la que garantiza CLS 0 por construcción pero elimina la tipografía propia en la primera visita lenta — rompería el requisito de paridad visual de `www-site` y el look Silkscreen es seña del sitio. Alternativa descartada: incrustar las fuentes en base64 dentro del CSS — convertaría 48 KiB en ~64 KiB dentro de una hoja render-blocking y perdería la descarga en paralelo.

4. **Los overrides de métricas del fallback son paso condicional, se mide antes de escribirlos.** Orden: aplicar decisiones 1–3 → re-audit → si CLS desktop sigue > 0.1, añadir `@font-face` de fallback con `size-adjust`/`ascent-override`/`descent-override`/`line-gap-override` sobre `Courier New` y `system-ui` hasta alinearse. Alternativa descartada: poner los overrides a ciegas ahora — `Silkscreen` es pixel art monoespaciada con métricas muy distintas a `Courier New`; un `size-adjust` mal calibrado cambia anchos de línea y puede crear corrimientos nuevos en el `h1` (`clamp(30px,5.2vw,54px)`), y no hay forma de adivinar el valor sin medir. El spec fija el resultado exigible (≤ 0.1), no el mecanismo, así que esta escalonada cabe dentro.

5. **El logo se regenera a 2× del hueco con escalado por vecino más cercano.** Comando base, en el mismo estilo documentado de `comprime-capturas.mjs`: `magick public/logo.png -filter point -resize 64x64 public/logo.png` (≈2–3 KiB desde 14.2 KiB). Se entrega 64×58 en lugar de 64×64 también es válido — el navegador ya deforma 480×432 dentro del cuadrado 32×32, así que mantener el hueco cuadrado preserva el aspecto actual sin introducir un cambio visible. `-filter point` es obligatorio: el filtro por defecto suaviza y mata el pixel art que `image-rendering: pixelated` intenta proteger. Alternativa descartada: pasar a WebP/AVIF — el `<img>` no tiene `<picture>`, `astro.config.mjs:112-116` fija el servicio de imágenes a `noop` (decisión deliberada: depender de `sharp` en la imagen Docker), y el beneficio sería ~1 KiB extra. Alternativa descartada: recortar la fuente a 32×32 exactos — se ve borrosa en pantallas HiDPI.

6. **La puerta vive en `www/test/` y se registra en `npm test`.** Un `test/assets.test.mjs` nuevo, con `node --test` y sin Playwright ni build (rápido y determinista), que afirma: (a) ningún par de archivos bajo `public/fonts/` tiene el mismo contenido; (b) el tamaño total de los `.woff2` en `public/fonts/` queda bajo el presupuesto del spec; (c) `tokens.css` declara una sola cara Inter y usa `font-weight` con rango; (d) `logo.png` no excede 2× su hueco declarado en los tres consumidores. Alternativa descartada: medir con Lighthouse en CI — exige red, Chrome y un despliegue; sirve para verificar el change pero no como puerta barata por commit. Alternativa descartada: `scripts/` sin test — no se correría en `npm test`. Hay que añadir el archivo a la lista explícita del script `test` en `package.json` (convención observada, si no, no corre).

7. **Se conserva la ruta `/logo.png` y se acepta hasta 4 h de asset viejo.** `public/` no pasa por el fingerprinting de Astro, así que el `max-age=14400` observado puede servir el PNG grande a un visitante reciente hasta 4 h. No se versiona el nombre: el logo es decorativo (`alt=""`), el degradado es "logo nítido vs logo algo borroso", no contenido roto. Alternativa descartada: renombrar a `logo-64.png` y tocar los tres call sites por un problema cosmético temporal.

## Risks / Trade-offs

- **El rango de peso variable no resuelve igual en un navegador muy viejo** → Safari ≥ 11, Chrome ≥ 60, Firefox ≥ 62 soportan VF con rango; en un hipotético cliente sin soporte cae a la instancia por defecto (`wght=400`), es decir: los títulos se verían más ligeros, no rotos. Mitigación: la auditoría posterior compara los pesos 400/600/700/800 en el render real (capturas Playwright que ya existen en `test/`), no solo los bytes.
- **Quitar tres archivos cambia URLs que alguien pudo cachear** → solo interesa a quien tenga la portada con cache viejo; las tres URLs huérfanas dejarán de existir y devolverán 404, pero ningún HTML las referenciará tras el deploy. Mitigación: el orden del change (CSS apunta a la nueva URL antes de borrar las viejas en el mismo commit) hace que nunca haya una versión desplegada que referencie un archivo ausente.
- **Preload puede desperdiciar bytes si una cara no pinta en el primer pliegue de cierta página** → se limitan a 2 hints y ambas caras (`--font-display` en `h1`/`h2`, `--font-body` en el párrafo) existen en todas las páginas públicas; directo/overlay/admin no heredan de `Base.astro` con el mismo `<head>`: verificar admin, que usa `AdminBase.astro`, y no agregar hints ahí si no aplica.
- **CLS podría no llegar a ≤ 0.1 solo con dedupe + preload** → previsto en la Decisión 4 con el escalón de métricas de fallback; el riesgo real es que el fix intermedio ya baste y los overrides se escriban igual. Mitigación: la tarea de auditoría es previa a la de overrides y puede cerrar el change sin tocar métricas.
- **El presupuesto en bytes puede fijarse demasiado ajustado y romper `npm test` en el futuro** → se expresa con holgura sobre lo alcanzado (~64 KiB de fuentes reales), no clavado al byte, y el mensaje de fallo nombra archivos y tamaños para que sea accionable.
- **Trade-off asumido**: los `.png` originales de `public/capturas/` (11 MiB) siguen viajando en la imagen Docker (`Dockerfile:11` copia `public/` completo). No es una métrica de Lighthouse y queda fuera; si se ataca, es su propio change.

## Migration Plan

1. Cambios de CSS y assets en un solo commit (no puede quedar una referencia a un archivo borrado).
2. `npm run build` en `www/` y `npm test` (con el nuevo `test/assets.test.mjs` registrado).
3. Verificación local antes de desplegar: servir `dist` con `node ./dist/server/entry.mjs` y correr Lighthouse desktop contra la URL local, para confirmar CLS ≤ 0.1 sin esperar al deploy.
4. Deploy con el flujo existente (`scripts/www-deploy.sh` → `www` + `www_cloudflare` en labserv001).
5. Re-audit en producción (`mc.chrislabs.net`, desktop preset) y captura del número nuevo en el PR/nota de archive.
6. **Rollback**: `git revert` del commit + redeploy. No hay migración de datos, no hay env nuevo, no hay formato de asset que consumir: las URLs viejas vuelven solas.

## Open Questions

- ¿Conviene que las fuentes terminen fingerprintadas bajo `/_astro/` (moviéndolas a `src/assets/` y referenciándolas por ruta relativa desde CSS, que es lo que Vite hash-ea) para heredar `immutable, max-age=31536000` y cerrar ahí el punto de caché? Es el mismo mecanismo que resolvería el `cache-insight` de 200 KiB solo para fuentes, y puede hacerse después sin tocar nada de lo aquí decidido.
- ¿`AdminBase.astro` debe recibir los mismos preloads? Depende de si el primer pliegue del panel usa las mismas caras; no afecta al contrato público.
- ¿El presupuesto de fuentes se fija en 64 KiB o en 80 KiB para dejar aire a un futuro tercer family? **Resuelto: 80 KiB** para el total de `public/fonts/` (lo alcanzado es ~64 KiB = 48.767 + 8.906 + 8.020), de modo que la puerta no se rompa si mañana entra un family más, y sigue siendo una reducción mayoritaria sobre los 207 KiB de partida.
