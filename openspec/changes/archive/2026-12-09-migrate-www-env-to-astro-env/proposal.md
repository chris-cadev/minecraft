# Proposal

## Why

Todo `www` lee entorno con `process.env` sin tipos (el proyecto ni siquiera tiene `@types/node`): un nombre mal escrito compila igual y falla en runtime, y nada documenta qué variables existen ni cuáles son opcionales. `astro:env` con schema da acceso tipado y validado con un solo punto de definición.

## What Changes

- Agrega las 10 variables restantes al schema `env` de `www/astro.config.mjs` (todas `server` + `secret` + `optional`): `SERVERS_JSON`, `TWITCH_CHANNEL`, `UMAMI_HOST_URL`, `UMAMI_WEBSITE_ID`, `APPLIER_URL`, `APPLIER_TOKEN`, `OVERLAY_TOKEN`, `ADMIN_USER`, `ADMIN_PASSWORD_HASH`, `PUBLIC_ONLY` (`DISCORD_INVITE_URL` ya está).
- Migra todos los lectores que corren en runtime Astro (4 `.astro`, `middleware.ts`, `lib/applier.ts`, `lib/overlay.ts`) a `import ... from 'astro:env/server'`, preservando semántica exacta (mismos defaults y fallbacks en el código, no en el schema).
- **No** se migran `lib/db.ts` ni `lib/twitch-chat.ts` (los importan tests de node puro, donde el módulo virtual `astro:env` no resuelve), ni `scripts/`/`test/` (node fuera de Astro). Queda documentado en el diseño.

## Capabilities

Ninguna (refactor puro, sin cambio de comportamiento observable): `skip_specs: true`.

## Impact

- Código: `www/astro.config.mjs`, 4 `.astro`, `middleware.ts`, `lib/applier.ts`, `lib/overlay.ts`.
- Sin cambios de entorno/compose: mismos nombres, mismos defaults.
- Riesgo bajo; regresión cubierta por `npm test`, `astro build` y spot checks con curl.
