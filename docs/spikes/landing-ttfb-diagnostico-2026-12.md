# Cómo diagnosticar un TTFB lento del landing (dic 2026)

> **Modo Diátaxis: How-to.** Pasos para reproducir el diagnóstico, sin teoría.
> El porqué de cada paso vive en
> [landing-ttfb-2026-12.md](./landing-ttfb-2026-12.md) (Explanation).

## Prerrequisitos

- Acceso SSH a labserv001 (`mise` + `.env` con `LABSERV_*`).
- `www` corriendo en `~/services/net.chrislabs/mc/www`.

## 1. Separar edge de origen (2 min)

```sh
# Origen directo (dentro del contenedor, sin túnel ni edge):
ssh -p "$LABSERV_PORT" "$LABSERV_USER@$LABSERV_HOST" \
  'cd ~/services/net.chrislabs/mc/www && docker compose -f docker-compose.yml \
  -f docker-compose.labserv001.yml exec -T www node -e \
  "const t0=Date.now(); fetch(\"http://127.0.0.1:4321/\").then(async r=>{await r.text(); console.log(Date.now()-t0+\"ms\")})"'

# Camino completo con bypass de caché (fuerza MISS):
for i in $(seq 1 10); do
  curl -s -o /dev/null --max-time 25 -w "r$i ttfb:%{time_starttransfer}\n" \
    "https://mc.chrislabs.net/?probe=$i-$RANDOM"; sleep 4
done
```

Si el origen es rápido (<200ms) y el camino completo no, el problema está
entre edge y túnel. Si el origen también se cuelga periódicamente, sigue al
paso 2.

## 2. Medir el loop del origen (5 min)

Fetches internos cada 2-3s durante varios ciclos del poller (30s) y marca
los que tarden >1s con timestamp:

```sh
ssh ... 'for i in $(seq 1 60); do
  docker compose ... exec -T www node -e "fetch(...).then(...if(ms>1000) console.log(timestamp, ms))";
  sleep 2; done'
```

Patrón "lento cada N segundos" = un timer bloquea el loop. Anota el periodo.

## 3. Bisecar el tick sospechoso (15 min)

1. Copia consistente de la DB (no mezclar archivos de distintos instantes):
   `docker cp` de `whitelist.db*` al host y de vuelta al contenedor como
   `copy.db*` (si falla con `database is locked`, regenera con
   `VACUUM INTO '/tmp/copy2.db'` dentro del propio contenedor).
2. Copia `src/lib/{presencia,db,mcstatus,servidores,presencia-client}.ts`
   al contenedor y corre un harness con `--experimental-strip-types`
   que temporice cada fase: `sondear` / `consolidarHoras` / `aprenderTipica`.
3. Subdivide la fase lenta (lectura vs cómputo vs escritura) hasta nombrar
   la línea: en nuestro caso fue `new Intl.DateTimeFormat` por muestra
   (5.6s) + fsyncs con `synchronous=FULL` (~7s).

## 4. Verificar el fix

- `npm test` en verde + 40 fetches internos sin TTFB >1s.
- 10 cargas con `Cache-Control: no-cache` sin TTFB >1s.
- `/` normal: 200 con `cf-cache-status: HIT`.

## Limpieza obligatoria

Borra del host y del contenedor todo lo copiado (`/tmp/opencode*`,
harness, copias de la DB). El diagnóstico no deja artefactos en prod.
