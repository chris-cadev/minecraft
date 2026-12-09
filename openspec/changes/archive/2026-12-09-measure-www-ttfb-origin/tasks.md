# Tasks — measure-www-ttfb-origin (diagnóstico, sin código)

## 1. Separar origen vs edge

- [x] 1.1 Medir TTFB directo al origen (labserv001, dentro del target `~/services/net.chrislabs/mc/www`): `curl` a `http://127.0.0.1:4321/` (www) y a `http://127.0.0.1:8080/` (caddy) con `-w "HTTP %{http_code} · TTFB %{time_starttransfer}s\n"`, 3 rondas cada uno; verificar que `/salud` local responde ~0.1s como control.
- [x] 1.2 Medir TTFB público en la misma ventana: `curl` a `https://mc.chrislabs.net/` (3 rondas) + `curl -sSI` para registrar `cf-cache-status` y `cache-control`; verificar si el edge sigue en `DYNAMIC`.
- [x] 1.3 Registrar `PRESENCIA_WRITER`, `PRESENCIA_INTERVALO_MS`, `SERVERS_JSON` (solo hosts, sin secretos) y `TWITCH_CHANNEL` del env del compose; verificar con `crontab -l` si existe el warmer `*/5 * * * * curl https://mc.chrislabs.net/`.

## 2. Correlacionar picos con el poller

- [x] 2.1 Muestrear TTFB local a `:4321/` cada 60s durante 15 min con timestamp y guardar a `/tmp/opencode/ttfb-muestras.log`; verificar que el log tiene ≥10 muestras con hora.
- [x] 2.2 Revisar `docker compose logs --tail=200 www` buscando `[www] sondeo de presencia` y errores de presencia/chat; verificar si los picos del log coinciden con ticks del poller.
- [x] 2.3 Escribir el hallazgo en el change (comentario o `hallazgos.md` fuera de artifacts): origen-lento vs edge-sin-caché, con números; verificar que la conclusión cita las 3 mediciones (directo, caddy, público).
