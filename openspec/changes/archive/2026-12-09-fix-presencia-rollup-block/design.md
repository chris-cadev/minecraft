# Design — fix-presencia-rollup-block

## Context

Ver `proposal.md` (Why). Medido en prod (labserv001, dic 2026): tick de 30s con ~17k muestras crudas bloquea el loop ~12.5s en `consolidarHoras` — 5.6s construyendo `Intl.DateTimeFormat` por muestra en `partsHora` (`src/lib/presencia.ts`) y ~7s en escrituras con `synchronous=FULL`. DB: 1.7MB + WAL 4.1MB (~1013 páginas, justo en el umbral de autocheckpoint 1000), `journal_size_limit=-1`, `busy_timeout=0`.

## Goals / Non-Goals

- Goals: tick total <200ms; TTFB origen <1s p99 con writer activo; sin cambiar datos ni copy.
- Non-Goals: no mover el writer de proceso, no cambiar esquema, no tocar el sondeo de red (ya acotado a ≤3s en fix anterior).

## Decisions

1. **Cachear `Intl.DateTimeFormat` por zona (Map módulo).** La construcción cuesta ~300µs; reutilizar una instancia por zona la baja a ~0. `formatToParts` es puro y thread-safe en un solo hilo. Alternativa (precomputar claves por ts): descartada, el cache del formatter es 3 líneas y cubre todos los usos (`claveHora`, `diaHora`).
2. **`synchronous=NORMAL` + `journal_size_limit` acotado (p. ej. 8MB).** En WAL, NORMAL es seguro (el WAL protege contra crashes; FULL solo añade fsync paranoico) y elimina el fsync por transacción que en disco lento cuesta segundos. El size limit evita que el WAL crezca sin cota y que el autocheckpoint procese montañas. Alternativa (worker thread para writes): descartada por costo — con 1+2 el tick cae a ms y no hay nada que aislar.
3. **`busy_timeout` 5000ms.** www + admin escriben en la misma DB (ingesta de Twitch en ambos); con timeout 0 el segundo escritor recibe `SQLITE_BUSY` y el tick muere (visto real). Con 5s espera su turno. Alternativa (serializar escritores a mano): descartada, SQLite ya lo hace con busy_timeout.
4. **Rollup cada N ticks (p. ej. cada 10) en vez de cada tick.** Los buckets son horarios: recomputarlos cada 30s es trabajo redundante. Guarda el `setInterval` de sondeo como está (las muestras sí son cada 30s) y corre `consolidarHoras` + `aprenderTipica` cada N. Alternativa (hilo separado): descartada, misma razón que 2.

## Risks / Trade-offs

- [NORMAL + crash a mitad de checkpoint] → Mitigación: WAL intacto, SQLite recupera al abrir; el writer reescribe muestras idempotentes (clave única por unidad+ts).
- [Rollup diferido hasta N×30s] → Mitigación: la curva es horaria; 5 min de retraso no se notan y el endpoint ya maneja `stale`.
- [Intl cacheado y cambio de zona en caliente] → Mitigación: clave por zona; si `PRESENCIA_TZ` cambia, se crea otro formatter (los viejos se desechan con el mapa).

## Migration Plan

1. Deploy `www` con el fix; verificar tick <200ms con el mismo harness de diagnóstico.
2. Rollback: revert + redeploy (pragmas viejos, formatter por muestra). Sin migración de datos.

## Open Questions

Ninguna.
