# Tasks

## 1. Schema central en astro.config.mjs

- [x] 1.1 Agregar las 10 variables al schema `env` (server + secret + optional, sin defaults) y regenerar tipos con `astro sync`; verificar con `tsc --noEmit` que no hay errores nuevos (los preexistentes de `@types/node` en `db.ts`/`mcstatus.ts`/`applier.ts` quedan igual)

## 2. Migrar lectores del runtime Astro

- [x] 2.1 Migrar `src/pages/index.astro`, `src/pages/admin/index.astro`, `src/pages/directo.astro` y `src/layouts/Base.astro` a `astro:env/server` con semántica idéntica; verificar con `tsc --noEmit` y que la home renderiza igual (status, tabs, tracking)
- [x] 2.2 Migrar `src/middleware.ts`, `src/lib/applier.ts` y `src/lib/overlay.ts` a `astro:env/server` con semántica idéntica; verificar con `tsc --noEmit`
- [x] 2.3 Dejar comentario en `src/lib/db.ts` y `src/lib/twitch-chat.ts` explicando por qué siguen con `process.env` (tests de node puro); verificar que esos archivos no importan `astro:env`

## 3. Regresión

- [x] 3.1 Pasar `npm test` (db/chat/chat-ingest), `astro build` y spot checks en dev (`/` 200, `/discord` 302/503 según env, `/admin` 401 sin credenciales y 404 con `PUBLIC_ONLY=1`); verificar `docker compose config` sin cambios
