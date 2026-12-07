# Design

## Context

`www/` es Astro SSR con componentes por sección (`index.astro` compone todo) y páginas guía (`plugins.astro`, `bonito.astro`) que comparten `Base.astro` + `guias.css`. El embed de Twitch ya usa mejora progresiva (solo enlaces en SSR, iframes vía JS). Ver proposal para el porqué.

## Goals / Non-Goals

- Goals: catálogo en código (sin BD), teaser + `/videos`, embed que no toca YouTube hasta el clic.
- Non-Goals: CMS, paginación, comentarios, autoplay, tracking de vistas, lightbox/dialog (se vio en FAQ y no se reutiliza aquí: la página es scrolleable).

## Decisions

1. **Catálogo en `src/lib/videos.ts` (ya iniciado) sobre env/BD.**
   Por qué: 1 video hoy, ritmo de canal esporádico; versionado en git basta y `tasks` queda trivial. Alternativa `VIDEOS_JSON` env: se descartó (duplica `SERVERS_JSON` sin necesidad; el deploy no debe cambiar por cada video).
2. **Facade propia `VideoYoutube.astro` sobre `lite-youtube` npm.**
   Por qué: cero dependencias, mismo patrón que `StreamEmbed` (SSR = enlace + thumbnail, JS = iframe `youtube-nocookie` con `autoplay=1`). Sin JS no hay iframe → cumple spec sin fallback extra.
3. **Teaser tras `Tutorial` en `index.astro`, página `/videos` clonando `plugins.astro`.**
   Por qué: el video refuerza "qué hacer ya adentro" (`/rtp`); la portada no promete "cómo entrar" con un video que no lo es. `plugins.astro` ya resuelve portada + secciones + volver a la guía.
4. **Thumbnail `hqdefault.jpg` remoto, sin descargar.**
   Por qué: evita peso en repo y regeneración; el `alt` describe el video. Riesgo de cambio de YouTube aceptado (el enlace `youtu.be` sigue válido).

## Risks / Trade-offs

- [Título real del video es Random teleport, no guía general] → Mitigación: titular en sitio como `/rtp`, no como "cómo entrar".
- [Thumbnail remoto caído] → Mitigación: el enlace + título siguen; la tarjeta no rompe layout (fondo + aspecto 16/9).
- [`www/src/lib/videos.ts` ya creado pre-plan] → Mitigación: tasks lo toman como punto de partida y lo completan, no se revierte.

## Migration Plan

Deploy normal `www:build/push/deploy`. Rollback: quitar `VideosTeaser` de `index.astro` + enlace de `Header` (la página `/videos` huérfana no rompe nada).

## Open Questions

Ninguna.
