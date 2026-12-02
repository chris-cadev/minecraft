# Proposal

## Why

Lighthouse 13.6 (desktop, `https://mc.chrislabs.net/`) marca **94** con todo en verde menos una métrica: **CLS 0.156** contra un umbral "good" de 0.1. La causa está atribuida por `cls-culprits-insight` como "Web font" en `Hero.astro:26` (`div.arte`). Y el diagnóstico de fondo es el mismo: `www/public/fonts/inter-{400,600,700,800}-latin.woff2` son **cuatro archivos byte-idénticos** (md5 `260c81a4759baf163c025001c4f27872`), cada uno una fuente **variable** con eje `wght 100–900` y nombre "Inter Regular", declarados como cuatro `@font-face` estáticos en `src/styles/tokens.css:22-49`. El navegador descarga 195 KiB de una fuente de 48 KiB: **207 KiB de las 329 KiB de la página (63%) son fuentes**, y la portada no tiene un solo `preload`. Arreglar esto quita ~143 KiB (44% del peso) y tres de los cuatro re-flujos por swap de fuente — el camino directo de 94 a ~99.

## What Changes

- **Una sola declaración de Inter variable.** Los cuatro `@font-face` de Inter se colapsan en uno con `font-weight: 100 900` apuntando a un único archivo; se eliminan las tres copias redundantes de `public/fonts/`. El renderizado no cambia: hoy el navegador ya aplica el peso al eje `wght` del archivo variable; declararlo como rango lo hace explícito y de una sola descarga.
- **Los pesos declarados dejan de ser decorativos.** Los `font-weight` numéricos que usan las hojas (`400`, `600`, `700`, `800`) deben seguir resolucionando contra la fuente variable. Si al colapsar se perdiera algún peso visible, se corrige la declaración, no el diseño.
- **Fuentes del primer pliegue precargadas.** `Base.astro` emite `<link rel="preload" as="font" crossorigin>` para el Inter variable y el Silkscreen 700 que pinta el `h1`, para que el swap ocurra cerca del FCP en vez de después de varias reflos.
- **Estabilidad de layout garantizada, no asumida.** Si tras lo anterior queda CLS residual en desktop, se añaden overrides de métricas del fallback (`size-adjust`/`ascent-override`/`descent-override`/`line-gap-override`) a la pila de respaldo hasta que CLS quede ≤ 0.1. Se mide, no se supone.
- **Logo entregado a su tamaño real.** `public/logo.png` es 480×432 y se muestra en un hueco de 32×32 (tres sitios, todos con `image-rendering: pixelated`). Se genera una versión a resolución de visualización (2×, 64 px de lado, escalado por vecino más cercano para no ensuciar el pixel art) y el comando reproducible queda documentado, al estilo de `scripts/comprime-capturas.mjs`.
- **Guardia automatizada del presupuesto.** Un chequeo de tests falla si reaparecen archivos de fuente byte-idénticos bajo nombres distintos o si las fuentes del camino crítico superan el presupuesto. Esto es lo que evita que la duplicación vuelva en el próximo peso que se agregue.

Sin cambios de diseño visual, de contenido, de API ni de rutas. No hay **BREAKING**: lo que ve el jugador es el mismo.

## Capabilities

### New Capabilities

- `www-asset-delivery`: cómo el sitio entrega sus assets estáticos propios (fuentes y logo de marca) — archivos sin duplicados, peso acotado en el camino crítico, carga temprana de lo que pinta primero y layout estable durante el swap de fuentes. Borde duradero: los requisitos de caché de assets y de imágenes de contenido que queden fuera de este change pueden vivir aquí después.

### Modified Capabilities

(none)

> `www-site` → "Visual parity with the reference design" exige conservar "Silkscreen display + Inter body type". Este change **no** modifica ese requisito: mantiene ambas familias y el mismo renderizado. Sirve como restricción a respetar, y por eso el delta nuevo incluye un escenario de paridad visual por peso.

## Impact

- `www/src/styles/tokens.css`: los 4 `@font-face` de Inter pasan a 1 con rango de peso; posibles bloques de métricas de fallback.
- `www/public/fonts/`: de 6 archivos (212 KiB) a 3 (Inter variable + Silkscreen 400 + Silkscreen 700).
- `www/src/layouts/Base.astro`: `<link rel="preload">` de las dos fuentes del primer pliegue.
- `www/public/logo.png` + sus tres consumidores (`Header.astro:10`, `admin/index.astro:56`, `admin/chat.astro:32`): misma referencia de ruta, archivo reemplazado; verificar que `image-rendering: pixelated` sigue dando bordes limpios a 2×.
- Tests: nuevo chequeo de presupuesto/duplicados en `www/test/`, sumado al runner `npm test`. Los tests UI existentes (`presencia-ui`, `mundos`, `onboarding`) no deben requerir cambios salvo aserciones de tipografía.
- Fuera de impacto: `dist/client/_astro/*` ya sirve `immutable, max-age=31536000`; los assets de `public/` siguen con el TTL de 4 h de Cloudflare (decisión de infra aparte, no en este change).
