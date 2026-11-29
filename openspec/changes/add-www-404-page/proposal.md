# Proposal

## Why

Las rutas desconocidas de `www/` (ej. `/asdf`, link viejo, typo en `/plguins`) devuelven hoy el 404 genérico del adapter Node, fuera del diseño y sin guía en español. Como la web es una guía privada para amigos, un callejón sin salida rompe la experiencia y no ayuda a volver al contenido real.

## What Changes

- Nueva página 404 propia en Astro (`src/pages/404.astro`) con el sistema visual existente (tokens, Silkscreen + Inter, `Base` + `Header` + `Footer`), copy en español y tono de la guía privada.
- Contenido útil para salir del error: título claro "Página no encontrada", explicación corta, acciones `Volver al inicio`, `Cómo empezar`, `Discord`, `Plugins` y `Soporte`, más skip-link y jerarquía `h1` única.
- Comportamiento HTTP correcto: responde `404` (no `200`), `noindex, nofollow`, sin JS requerido, responsive sin overflow a 390px.
- Sin cambios de auth ni API: `/admin/*` sigue en middleware (401 / 404 en `PUBLIC_ONLY=1`) y `/api/*` mantiene sus respuestas actuales; el 404 custom es solo para páginas.

## Capabilities

### New Capabilities

- Ninguna.

### Modified Capabilities

- `www-site`: suma el requirement de página 404 pública en español (layout, copy, navegación de salida, status 404, noindex, responsive y accesibilidad base).

## Impact

- Afecta: `www/src/pages/404.astro` (nuevo), posiblemente estilos locales en ese archivo; nada más.
- No afecta: `middleware.ts`, `/admin/`, `/api/*`, `SERVERS_JSON`, whitelist, SQLite, env, docker/compose, Cloudflare, Umami/Stripe/Twitch.
- Fuera de alcance: 404 custom para `/api/*` en JSON, redirecciones/alias de URLs viejas, logging de 404s, i18n (solo español), juegos/animaciones pesadas en la página.
