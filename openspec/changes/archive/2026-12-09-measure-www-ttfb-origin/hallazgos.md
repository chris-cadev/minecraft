# Hallazgos — medida TTFB landing (2026-12-09, en curso)

## Mediciones

| Ruta | Resultado |
|---|---|
| `www` interno (`exec -T www node fetch 127.0.0.1:4321/`) | **200, 77ms, 74.082 bytes** (tibio) |
| `caddy` interno (`wget :80/salud`) | `{"ok":true}` |
| Público `https://mc.chrislabs.net/` (3 rondas, tibio) | 0.171s / 0.159s / 0.155s, `cache-control: public, s-maxage=60, stale-while-revalidate=300`, **`cf-cache-status: DYNAMIC`** |
| Público frío (medición previa misma sesión) | **5.9s y 8.3s TTFB** |
| `/videos`, `/salud`, fuente woff2 (público) | 0.11s / 0.14s / 0.16s (`REVALIDATED` el estático) |

Nota: `curl` directo a `127.0.0.1:4321/8080` en el host falla (HTTP 000): el compose
de labserv001 resetea `ports: []` en `www` y `caddy` (solo ingress por túnel), así
que la medida de origen se hace con `exec -T` dentro del contenedor. Ajustar el
runbook final con ese detalle.

## Env / cron (labserv001, sin secretos)

- `PRESENCIA_WRITER=1`, `PRESENCIA_INTERVALO_MS=30000`, `PRESENCIA_TZ=America/Tijuana`
- `TWITCH_CHANNEL=somerice__` (hay ingesta IRC en www + admin)
- `SERVERS_JSON`: 4 hosts `stallion-*.tun.ply.gg` (túneles playit.gg; el sondeo SLP/RakNet va contra ellos cada 30s)
- **Warmer NO instalado**: `crontab -l` sin entrada `curl https://mc.chrislabs.net/` (el README lo documenta, pero no existe en el host)
- `www` Up 2 días, healthy; logs sin errores de presencia/chat en la cola visible

## Muestreo 10×60s

## Muestreo completo 10/10 (16:06–16:15Z): 79, 67, 77, 76, 77, 74, 71, 75, 88, 74ms.
Origen interno siempre < 100ms: el SSR jamás es el cuello. 2.1 y 2.3 cerradas.

## Corrección (16:12Z): el frío NO es el origen, es el túnel

- `www` interno estable en **67-80ms en 6+ muestras seguidas**: el SSR jamás tarda.
- Público en la misma ventana: **6.05s → 1.0s → 0.94s → 0.66s** (decae por rondas).
- Conclusión corregida: los 6-8s viven en el camino **edge → túnel cloudflared → Caddy**
  (túnel frío o dial inicial), no en Node/SQLite/poller. El origen siempre estuvo sano.
- Esto refuerza la Cache Rule (con `HIT` el público jamás atraviesa el túnel) y el
  warmer recién instalado (mantiene tibio el camino del túnel).

> Nota: la hipótesis anterior (event-loop bloqueado por SQLite/poller) queda
> descartada por las 6+ muestras internas estables; se conserva abajo como registro.

- **Origen tibio sano** (77ms interno, 0.15s público). El frío de 6-8s es intermitente,
  consistente con event-loop bloqueado (SQLite síncrono + tick de presencia de 30s
  contra 4 túneles playit.gg con timeouts de hasta 2.5-5s) o JIT frío tras silencio.
- **Edge no cachea el HTML**: `DYNAMIC` aun con `s-maxage=60`. Sin Cache Rule, cada
  visitante frío paga el origen frío. Sin warmer en cron, nada lo templa.
