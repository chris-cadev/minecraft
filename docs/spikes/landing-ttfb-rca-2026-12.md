# RCA: TTFB 6-13s intermitente en el landing (dic 2026)

> Análisis de causa raíz. Hechos y evidencia en
> [landing-ttfb-2026-12.md](./landing-ttfb-2026-12.md) (Explanation);
> procedimiento reproducible en
> [landing-ttfb-diagnostico-2026-12.md](./landing-ttfb-diagnostico-2026-12.md)
> (How-to). Fix implementado en `fix-presencia-rollup-block` (archivada).

## 1. Problema e impacto

`GET https://mc.chrislabs.net/` respondía 6-13s de forma intermitente
(p50 ~0.2s). Impacto real acotado: solo el primer visitante tras silencio
o con bypass de caché — el resto recibía `HIT` a ~0.2s. Cero errores 5xx;
era latencia, no caída.

## 2. Línea de tiempo

```mermaid
flowchart LR
    R["Reporte<br/>fría 6-8s / tibia 0.2s"] --> D["Descarte<br/>origen 67-88ms, túnel sano"]
    D --> P["Pista falsa<br/>patrón 1-de-N; http2 + ha=1 no lo quitan"]
    P --> C["Causa<br/>probes internas: bloqueo 11-14s cada 30s"]
    C --> B["Confirmación<br/>integrar 5.6s + escrituras 7s"]
    B --> F["Fix<br/>formatter + pragmas + rollup c/10"]
    F --> V["Verificación<br/>40-40 menor 1s, bypass menor 0.3s"]
```

## 3. Cinco porqués

1. **¿Por qué tardaba el TTFB?** El event loop de Node estaba bloqueado
   ~12s y el request esperaba turno.
2. **¿Por qué se bloqueaba?** `consolidarHoras` corre síncrono
   (`node:sqlite` no tiene API async) sobre ~17k muestras.
3. **¿Por qué tardaba 12s con tan pocos datos?**
   a) `new Intl.DateTimeFormat` por muestra (~300µs × 17k ≈ 5.6s);
   b) `synchronous=FULL` + disco lento: un fsync por upsert (~7s).
4. **¿Por qué cada 30s exactos?** El poller de presencia corre en el mismo
   proceso que el SSR y el rollup iba en cada tick.
5. **¿Por qué nadie lo vio antes?** Sin monitoreo de loop lag; los tests usan
   datasets de juguete (el costo es O(muestras), invisible en chico); y el
   warmer + Cache Rule escondían el síntoma al público.

```mermaid
flowchart TD
    A[TTFB 7-13s] --> B[loop bloqueado 12s]
    B --> C[consolidarHoras síncrono]
    C --> D[Intl por muestra: 5.6s]
    C --> E[fsync por upsert: 7s]
    D --> F[solo visible con datos reales]
    E --> G[síncrono FULL + disco lento]
    B --> H[cada 30s: comparte proceso con SSR]
```

**Causa raíz:** el rollup de presencia —construcción repetida de
`Intl.DateTimeFormat` más escrituras con `synchronous=FULL`— bloqueaba el
único hilo de Node ~12s por tick, y el SSR comparte ese hilo.

**Causas contribuyentes:** writer y servidor en el mismo proceso; WAL sin
`journal_size_limit` (4MB en el umbral de checkpoint, pista falsa que costó
una tarde); `busy_timeout=0` (vimos `SQLITE_BUSY` real entre www y admin);
sin medición de loop lag en ningún lado.

## 4. Acciones

| # | Acción | Tipo | Estado |
|---|---|---|---|
| 1 | Formatter cacheado por zona | correctiva | hecha |
| 2 | `synchronous=NORMAL` + `journal_size_limit` 8MB | correctiva | hecha |
| 3 | `busy_timeout` 5000ms | correctiva | hecha |
| 4 | Rollup cada 10 ticks | correctiva | hecha |
| 5 | Runbook de diagnóstico (how-to) | preventiva | hecha |
| 6 | Log de loop lag si un tick pasa de N segundos | preventiva | **pendiente** |
| 7 | Test con volumen realista de muestras (17k, no 10) | preventiva | **pendiente** |

Las pendientes 6-7 son las que hubieran atrapado esto antes de prod. Si
quieres, las capturo como change chico.
