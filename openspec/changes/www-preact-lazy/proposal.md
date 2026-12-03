# Proposal

## Why

En producción, `www/` tarda en cargar de forma intermitente, con el peor caso justo después de un periodo sin tráfico: el primer visitante paga el request completo (edge frío + túnel frío + SSR con ~15 queries SQLite síncronas). El healthcheck de Docker calienta el origen pero nunca atraviesa el túnel, y ninguna página HTML emite `Cache-Control`, así que el edge jamás puede servir un snapshot.

## What Changes

- Las zonas dinámicas del landing (`Trafico` por mundo, badges `En línea`, barra de donaciones) dejan de calcularse en el SSR: el servidor entrega shell + skeletons accesibles y los datos llegan por fetch diferido.
- Se adopta Preact (`@astrojs/preact`) para dos islas: `TraficoIsland` (`client:visible`) y `DonarIsland` (`client:idle`), reutilizando los endpoints JSON existentes.
- El landing (`/`) emite `Cache-Control: public, s-maxage=60, stale-while-revalidate=300` para que el edge sirva snapshot al primer visitante mientras revalida en fondo.
- Se añade `GET /salud` ligero (`SELECT 1`, sin render) y el healthcheck Docker apunta ahí; se documenta un warmer periódico contra la URL pública (atraviesa edge + túnel, lo que el healthcheck no hace).
- Sin cambios visuales una vez hidratado: mismo diseño, mismos textos, mismo contrato "inalcanzable ≠ vacío" (nunca un 0 por falta de dato).

## Capabilities

### New Capabilities

(none — todo lo nuevo cuelga de la capacidad existente del sitio)

### Modified Capabilities

- `www-site`: el estado en vivo deja de resolverse en el SSR (hoy vía muestras cacheadas, spec aún describe ping por request) y pasa a hidratarse en cliente desde skeletons; el HTML del landing pasa a ser cacheable en edge con revalidación en fondo; se añade endpoint de salud ligero.

## Impact

- Código: `www/src/pages/index.astro` (ya no llama a `modeloPresencia`/`resumenMesDonaciones` en SSR), `www/src/components/Trafico.astro` + `ServerGrid.astro` (shells), nuevas islas Preact, `www/src/pages/api/salud.ts`, `astro.config.mjs` (integración Preact), `www/Dockerfile` + `docker-compose.labserv001.yml` (healthcheck), `www/package.json` (deps `preact`, `@astrojs/preact`).
- Sistemas: Cloudflare edge (nuevo comportamiento de caché en `/`), cron del host labserv001 (warmer público documentado, sin código).
- Fuera de alcance explícito: separar el poller de presencia y el ingest IRC fuera del proceso web (se documenta como follow-up en design, no se implementa aquí); resto de páginas (`/directo`, `/donar`, admin) sin cambios.
