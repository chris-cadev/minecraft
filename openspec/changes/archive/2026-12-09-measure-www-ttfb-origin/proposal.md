# Proposal

## Why

El landing (`/`) tarda 6-8s en TTFB en frío y 0.15-0.2s en tibio, mientras `/videos` y `/salud` responden en ~0.1s por el mismo túnel y contenedor. Sin separar origen vs edge no se sabe si el cuello es el SSR/DB/poller o Cloudflare/túnel, y cualquier fix sería a ciegas.

## What Changes

- Runbook de diagnóstico repetible contra labserv001: `curl` local a `www:4321` vs `caddy:80` vs `https://mc.chrislabs.net/`, con TTFB y `cf-cache-status`.
- Muestreo de TTFB del origen en el tiempo (cada minuto, con timestamp) para correlacionar picos con el tick de presencia (`PRESENCIA_INTERVALO_MS`) y con el sondeo SLP/RakNet.
- Verificación del warmer (`*/5 * * * * curl https://mc.chrislabs.net/`) y de `PRESENCIA_*` en el env del compose.
- Registro de hallazgos (origen vs edge) como salida del change; sin cambios de código ni de infra.

## Capabilities

### New Capabilities

Ninguna: este change no cambia comportamiento del sistema, solo mide.

### Modified Capabilities

Ninguna: no cambian requirements.

## Impact

- Solo lectura en labserv001 (curl, logs, `crontab -l`, `env`). Cero deploy, cero downtime.
- Salida: evidencia que decide si `fix-www-ttfb-cache-poller` ataca origen, edge o ambos.
