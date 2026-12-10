# Proposal

## Why

El tick de presencia bloquea el event loop de Node ~12s cada 30s (medido en prod: `consolidarHoras` 12.5s — 5.6s construyendo `Intl.DateTimeFormat` por muestra + ~7s de escrituras con `synchronous=FULL`). Cualquier request que cae en esa ventana paga 7-13s de TTFB.

## What Changes

- Cachear un `Intl.DateTimeFormat` por zona en `src/lib/presencia.ts` en vez de construir uno por muestra.
- `PRAGMA synchronous=NORMAL` (+ `journal_size_limit` para acotar el WAL de ~4MB) en `src/lib/db.ts`.
- `busy_timeout` > 0 con reintento para escritores concurrentes (www + admin ingieren Twitch contra la misma DB).
- Rollup horario cada N ticks en vez de cada tick (los buckets horarios no cambian en 30s).
- Verificación con el mismo harness de diagnóstico: el tick debe bajar de ~12s a <200ms.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `server-presence`: el rollup horario y el muestreo no SHALL bloquear el loop del servidor (`Sample retention and hourly rollup` + `Periodic occupancy sampling`).
- `www-site`: el TTFB de origen se mantiene <1s p99 con el escritor activo.

## Impact

- `www/src/lib/presencia.ts` (formato de zona cacheado, frecuencia de rollup), `www/src/lib/db.ts` (pragmas), tests unitarios (`presencia.test.mjs`).
- Sin cambios visuales, sin cambios de esquema, sin cambios de copy. Deploy normal (`www:build/push/deploy`).
