# Design

## Context

- `www/` es Astro 5 SSR (`output: 'server'`) con adapter Node `standalone`. Hoy no existe `src/pages/404.astro`, así que las rutas desconocidas caen al 404 genérico del adapter, fuera del diseño.
- Patrón establecido: páginas públicas (`index.astro`, `plugins.astro`) usan `Base` + `Header` + `Footer`, skip-link `Saltar al contenido`, tokens en `tokens.css` y clases globales (`.contenedor`, `.btn`, `.kicker`). Ver proposal.md para el porqué.
- Restricción: no tocar `middleware.ts` (auth admin) ni `/api/*`. El 404 custom es solo para páginas.

## Goals / Non-Goals

**Goals:**
- 404 en español con el sistema visual existente que devuelva HTTP 404 real y guíe de vuelta al contenido (inicio, empezar, Discord, plugins, soporte).
- Cero JS requerido, responsive 390px sin overflow, accesible (skip-link, un `h1`, `noindex`).

**Non-Goals:**
- 404 JSON para `/api/*`, redirects de URLs viejas, logging/métricas de 404s, i18n, animaciones o assets nuevos.

## Decisions

- **Archivo `src/pages/404.astro` (convención Astro) sobre catch-all en middleware.**
  Rationale: Astro SSR sirve `404.astro` para rutas no matcheadas sin tocar el middleware de admin; un catch-all manual arriesga tapar `/admin/*` y `/api/*`.
  Alternativas descartadas: rewrite en `middleware.ts` (acopla auth con páginas), `dist/404.html` estático (no aplica en SSR standalone), redirect a `/` (devuelve 200/3xx y confunde + pierde SEO correcto).

- **Reutilizar `Base` + `Header` + `Footer` con estilos locales mínimos.**
  Rationale: paridad visual gratis (tokens, fuentes, Umami condicional) y mismo header/footer que el resto; el contenido central copia la estructura `.portada` de `plugins.astro` con `kicker` + `h1` + descripción + `.acciones`.
  Alternativa descartada: layout nuevo o importar `guias.css` entero (carga estilos de guías que esta página no necesita).

- **Fijar estado HTTP y SEO en el frontmatter: `Astro.response.status = 404`, `title`/`description` en español, `robots: noindex, nofollow`.**
  Rationale: el adapter no garantiza el 404 sin fijarlo explícito en SSR; `noindex` evita que el error se indexe.
  Alternativa descartada: confiar en el status por defecto de Astro.

- **Enlaces absolutos de salida: `/`, `/#empezar`, `/#discord`, `/plugins`, `/support`.**
  Rationale: desde una URL arbitraria (`/foo/bar`) los enlaces relativos se romperían; los absolutos siempre resuelven. Se enlaza a secciones reales existentes (ver `Header.astro`/`Footer.astro`).
  Alternativa descartada: solo botón "volver atrás" con JS/history (no funciona sin JS ni para llegada directa).

## Risks / Trade-offs

- [Riesgo] El adapter Node podría servir su 404 sin pasar por `404.astro` en algún modo → Mitigación: fijar `Astro.response.status = 404` y verificar con `build + preview` y con imagen docker (`standalone`) abriendo `/ruta-que-no-existe` y mirando status + body.
- [Riesgo] `Header` lee `TWITCH_CHANNEL` vía `loadCanal(process.env…)` → Mitigación: `loadCanal` ya degrada a vacío (mismo patrón que `index.astro`); la 404 no añade lectura de env nueva.
- [Trade-off] Duplicar 4-5 enlaces de navegación en la 404 que si cambian quedan viejos → se acepta: son las rutas estables del footer; no se crea componente nuevo para un solo uso.

## Migration Plan

- Deploy: añadir un solo archivo `www/src/pages/404.astro`; `astro build` lo incluye. Sin migración de datos, sin env nueva, sin cambio en compose.
- Rollback: borrar el archivo vuelve al 404 genérico anterior.

## Open Questions

- Ninguna que bloquee specs o tareas. Copy exacto del `h1`/párrafo se cierra en implementación siguiendo el tono de `plugins.astro`/`support.astro`.
