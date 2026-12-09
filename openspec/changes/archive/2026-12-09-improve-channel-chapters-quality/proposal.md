# Proposal: improve-channel-chapters-quality

## Why

La primera corrida real (Capturando Vacas, 19 capítulos) mostró que la detección coloca bien los tiempos pero los títulos son desiguales: la mitad narra el video (`Enderman en la selva`, `Cruce con un animal`) y la otra mitad es relleno (`Juego en un entorno natural`, `Final del juego`). Además la spec actual enfatiza no-redondez de timestamps, cuando lo que importa es que cada capítulo tenga sentido narrativo, descriptivo y de búsqueda. Sin ese reframe, el VLM optimiza describir frames en vez de titular capítulos que ahorren ver el video.

## What Changes

- La calidad de capítulo se define por sentido narrativo/descriptivo/SEO, no por no-redondez: fronteras donde cambia lo que pasa, títulos que describen, dan ganas de clickear y matchean búsquedas en español.
- El prompt del VLM cambia de "describe el frame" a "titula como miniatura de texto" (narrativo + click + SEO, ≤6 palabras, con ejemplos bueno/malo del propio canal).
- La evaluación se mide contra beats narrativos (capítulos manuales de referencia: cofre/cueva/corral/cruce), no contra gaps ni redondez.
- Los títulos heredan la estrategia SEO de tags que ya funciona (`como llevar vacas en bote minecraft`).

## Capabilities

### New Capabilities

- `channel-chapters`: define completa la capacidad (consolida el delta sin archivar de `channel-video-chapters` y reframing de calidad). Al archivar crea `specs/channel-chapters/spec.md`; el change anterior queda como historial de implementación sin archivar para no duplicar la spec.

### Modified Capabilities

(none — la capacidad aún no existe en `openspec/specs/`; este change la crea completa)

## Impact

- `channel/scripts/chapters.py`: prompt VLM + ejemplos; posible ajuste de reglas difusas hacia cambios de contenido (no cambia interfaz CLI).
- `channel/scripts/prefill.py`, TUI: sin cambios (consumen capítulos igual).
- Evaluación: corrida contra Capturando Vacas comparada con beats manuales.
