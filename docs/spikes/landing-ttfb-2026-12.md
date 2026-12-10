# Por qué el landing tardaba 7-13s en frío (dic 2026)

> **Modo Diátaxis: Explanation.** Este documento explica *por qué* pasaba,
> no cómo reproducirlo. El procedimiento paso a paso vive en
> [landing-ttfb-diagnostico-2026-12.md](./landing-ttfb-diagnostico-2026-12.md)
> (How-to). Implementado en: `fix-presencia-rollup-block` (archivada).

## El fenómeno

`GET /` tardaba 6-13s de forma intermitente y el resto del tiempo 0.15-0.2s.
Con la Cache Rule (`cf-cache-status: HIT`) siempre era rápido; el frío solo
aparecía en `MISS`/`BYPASS`. Los recursos (fuentes, imágenes, CSS, Umami)
siempre cargaban en <200ms: todo el delay era espera del primer byte.

```mermaid
flowchart LR
    V[Visitante] -->|TTFB 0.2s o 7-13s| E[Edge Cloudflare]
    E -->|HIT: sirve snapshot| V
    E -->|MISS: atraviesa| T[Túnel cloudflared]
    T --> C[Caddy :80]
    C --> W[www:4321 Astro SSR]
    W -->|SSR 67-88ms siempre| C
    style W fill:#1d2a18
```

El origen medía 67-88ms *siempre* (sampler 10/10 + 40 fetches internos).
Si el origen es sano y el edge cachea, ¿de dónde salían los 13s?

## La causa: un loop bloqueado cada 30s

El escritor de presencia corre cada 30s. Su `consolidarHoras` tardaba
**~12.5s síncronos** (medido por bisección del tick real contra copia de la
DB). Durante esos 12s el event loop de Node — un solo hilo — no atiende a
nadie: cualquier request que cae en esa ventana espera.

```mermaid
flowchart LR
    subgraph tick ["tick cada 30s"]
        direction TB
        S["sondeo red<br/>0.4s async, no bloquea"]
        B["consolidarHoras<br/>12.5s SÍNCRONO: loop congelado"]
        L["libre ~17s"]
        S --> B --> L
    end
    R1["request r1<br/>80ms"] --> L
    R2["request r2<br/>80ms"] --> L
    R3["request r3<br/>13.4s: cayó en B"] --> B
    R4["request r4<br/>80ms"] --> L
    style B fill:#5a1f1f
```

Dos sub-causas sumaban esos 12.5s, ninguna era "la DB está lenta":

1. **`Intl.DateTimeFormat` construido por muestra** (`partsHora`): ~300µs
   × ~17k muestras ≈ **5.6s**. El formatter es puro y cacheable; se
   construía 17,000 veces por tick.
2. **Escrituras con `synchronous=FULL` en disco lento**: ~7s en fsyncs de
   147 upserts. En WAL, `NORMAL` es seguro y elimina el fsync por
   transacción. (El WAL medía 4.1MB justo en el umbral de autocheckpoint,
   lo que primero nos hizo sospechar del checkpoint — hipótesis descartada:
   el bloqueo era CPU+I/O del propio rollup, no el checkpoint.)

## Hipótesis descartadas y por qué

| Hipótesis | Evidencia en contra |
|---|---|
| Contenedor frío / JIT | `/salud` y `/videos` respondían en 0.1s mientras `/` tardaba 8s |
| HTML pesado | 74KB; todo el delay era pre-primer-byte |
| Túnel QUIC podrido | Patrón rotativo ~1/4 con stalls de 9-13s; tras `--protocol http2` + `--ha-connections 1` el patrón **persistió idéntico** |
| DB lenta o enorme | 1.7MB, 17k filas, queries en ms; `VACUUM INTO` limpio reproduce el bloqueo igual |

## Alternativas consideradas

- **Worker thread para SQLite**: descartado — con el formatter cacheado y
  `NORMAL`, el tick cae a ms; no hay nada que aislar y un worker no quita el
  lock de escritura de SQLite de todos modos.
- **Proceso escritor separado**: descartado por costo para un tick de ms.
- **`busy_timeout`**: sí adoptado (5000ms) — www + admin ingieren Twitch
  contra la misma DB y se vio un `SQLITE_BUSY` real entre escritores.
- **Rollup cada N ticks**: adoptado (cada 10) — los buckets son horarios,
  recomputarlos cada 30s era trabajo redundante.

## Decisión

Fix de ~5 líneas (formatter cacheado + pragmas + rollup cada 10 ticks).
Verificado: 40/40 fetches internos <1s, 10/10 bypass <0.3s, `/` en 0.14s.
El warmer + Cache Rule siguen vigentes para el MISS residual que ningún
fix de origen puede eliminar.
