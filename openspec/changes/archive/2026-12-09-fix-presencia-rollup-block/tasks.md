# Tasks — fix-presencia-rollup-block

## 1. Quitar el bloqueo del loop

- [x] 1.1 Cachear `Intl.DateTimeFormat` por zona en `src/lib/presencia.ts` (Map a nivel módulo en `partsHora`); verificar con `npm test` en verde y que `claveHora`/`diaHora` devuelven lo mismo que antes.
- [x] 1.2 Fijar pragmas en `src/lib/db.ts` (`synchronous=NORMAL`, `journal_size_limit` acotado, `busy_timeout` 5000ms); verificar con `npm test` en verde y relectura de los pragmas contra DB temporal.
- [x] 1.3 Correr `consolidarHoras` + `aprenderTipica` cada N ticks (p. ej. 10) en vez de cada tick en `iniciarPoller`; verificar con test que el sondeo sigue cada intervalo y el rollup respeta la cadencia.

## 2. Verificar en prod

- [x] 2.1 Deploy con `mise run www:build`, `mise run www:push`, `mise run www:deploy`; verificar con el harness de diagnóstico que el tick baja de ~12s a <200ms y con 40 fetches internos que no hay TTFB >1s.
- [x] 2.2 Confirmar en vivo 10 cargas con `Cache-Control: no-cache` sin TTFB >1s; verificar `cf-cache-status` sigue `HIT` en `/` normal.
