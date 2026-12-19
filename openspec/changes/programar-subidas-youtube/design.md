# Design

## Context

Ver `proposal.md` para la motivación. El estado actual: `upload.py` hace subida resumable con `--from-file` e imprime la URL; `meta.py` genera y lee sidecars TOML; `prefill.py --write` produce el sidecar y la TUI lo abre en nvim vía `openTomlInEditor`; `toml.ts` centraliza lectura, escritura y validación; `index.tsx` llama a Python con `runPy` y ya tiene `UploadForm`, `Select`, `Msg` y `ProgressBar`. Todo corre en la máquina de desarrollo, con `videos/` apuntando a `/mnt/Persist` y secretos en `channel/.secrets/`. No hay estado persistente de subidas: cada ejecución es independiente.

## Goals / Non-Goals

**Goals:**

- Separar intención (TOML editable) de estado (almacén local persistente) sin duplicar fuentes de verdad.
- Hacer que la hora exacta de publicación la mantenga YouTube, no un reloj local.
- Apoyar la subida en un binario maduro con superficie pequeña, verificable y sin dashboard.
- Integrar la programación en la TUI existente reutilizando el gate de metadata, sin duplicar validaciones.
- Permitir operación por comandos cortos con mensajes accionables.

**Non-Goals:**

- daemon permanente, timers con horas fijas ni scheduling dentro del contenedor en esta entrega;
- thumbnails, playlists ni metadatos adicionales en la subida programada;
- cambiar `upload.py`, `manage.py` ni los templates de `copy/`;
- mover videos o secretos al repositorio;
- publicar desde la máquina remota `labserv001`.

## Decisions

### 1. Subida por binario externo fijado, no código nuevo de OAuth

Usar `porjo/youtubeuploader` (Go, Apache-2.0, desde 2015) en versión fijada `v1.26.0`, descargado con su `checksums.txt` y verificado por SHA-256. Acepta `-metaJSON` con `publishAt` y `privacyStatus`, `filename`, `thumbnail`, `playlistID`, `quiet` y token en `request.token`.

Alternativas descartadas: `tokland/youtube-upload` depende de `oauth2client`, deprecado por Google desde 2017 y último release de 2018 (rompe con Python 3.13 por el módulo `cgi` removido); `ytq` es de 2026 e introduce una implementación Rust propia; las herramientas con Selenium/CDP automatizan la sesión real del canal y son frágiles y riesgosas para los términos de servicio; los uploaders con dashboard web exponen puertos y superficie innecesaria.

### 2. TOML = intención, SQLite = estado

`publish_at` y `timezone` viven en `[video]` del sidecar, junto a título y tags, porque son decisiones del humano y ya existe un flujo de edición en nvim. SQLite guarda solo lo que ocurrió: `stem` como PRIMARY KEY, ruta del mp4 y del sidecar, fecha local, zona, ISO calculado, `status`, `video_id`, `uploaded_at`, `attempts` y `error`. El TOML es la única fuente de intención; si el humano edita la fecha después, vuelve a registrar y la fila se actualiza en vez de duplicarse.

Alternativa descartada: usar el TOML como base de datos — sin escritura atómica, locks ni índices, y con riesgo de que el editor y el worker escriban a la vez.

### 3. Zona IANA resuelta en el backend

`upload_queue.py` convierte `YYYY-MM-DD HH:mm` + zona IANA a ISO 8601 con offset numérico usando `zoneinfo` de la stdlib. Se calcula el offset **de la fecha elegida**, por lo que `America/Tijuana` da `-08:00` en diciembre y `-07:00` en julio. YouTube recibe `2026-12-22T18:00:00-08:00`. La TUI solo muestra el resultado para confirmación; no calcula el offset para no duplicar la regla.

### 4. Publicar antes de la fecha, con colchón

`publishAt` debe ser futura al insertar y YouTube procesa el video antes de publicarlo. Un parámetro `lead_hours = 24` en un `config.toml` de configuración define cuándo se considera un video listo para subir. La fecha de publicación es la que ve el operador; la fecha de subida es libre y se registra por separado.

### 5. Disparo manual, con timer opcional

La acción `tick` es un comando que el operador corre cuando tiene oportunidad (o un botón en la TUI). El contenedor es de un solo uso (`docker run --rm`), con `restart` innecesario. Si más adelante se quiere autonomía, un timer de systemd en el host con `Persistent=true` puede disparar el mismo comando sin cambiar el diseño. Se descartaron `supercronic` y un loop interno porque solo aportan valor con cola por horas fijas; se descartó `ofelia` porque requiere el socket de Docker, equivalente a root en el host.

### 6. TUI como cliente delgado

Un solo `upload_queue.py` con `list --json`, `add --from-file`, `cancel`, `status`, `tick` y `doctor`, invocado con el mismo `runPy` que ya existe. `UploadForm` recibe `mode: 'upload' | 'queue'`: conserva template, capítulos, nvim, validación de límites y `Msg`, y solo cambia el paso de fecha, el texto de confirmación y el comando final. `components.tsx` amplía los badges; `toml.ts` amplía `TomlInfo` con los dos campos nuevos. Se mantiene la regla de un solo `Select` activo por pantalla y la doble confirmación al cancelar.

### 7. Seguridad

La ruta programada **reutiliza** el `client_secrets.json` y el refresh token de `channel:auth`: `export-uploader-token.py` traduce el `token.json` de google-auth (`token`) al JSON de `oauth2.Token` que lee Go (`access_token`), sin contactar a Google. El binario acepta client `installed` o `web`, así que no hace falta crear otro client: con el cache armado no corre su propio flujo OAuth (que pediría tres scopes: `youtube.upload`, `youtubepartner` e `youtube`). Preferir un token concedido solo con `youtube.upload`. El token traducido se monta rw en el contenedor; ningún secreto entra a la imagen ni al repo. Contenedor non-root, sin puertos publicados, sin socket de Docker y con rootfs de solo lectura donde sea posible. Falta el token, el binario o el mp4 → `doctor` nombra la causa y cómo corregirla. El token es `0600`, así que el compose corre con `${UID:-1000}:${GID:-1000}` (non-root) y `doctor` comprueba su lectura desde dentro del contenedor. El binario sin `-quiet` emite `Progress: … (42%) …`; `upload_queue.py` lo traduce a `progreso: N%` en stderr —el mismo protocolo de `upload.py`— y cierra con `progreso: 100%`, de modo que la TUI usa una sola barra para ambos flujos.

## Risks / Trade-offs

- **Crash entre la respuesta de YouTube y el guardado del `video_id`** → se escribe una fila `uploading` antes de llamar al binario; al reiniciar, las filas colgadas se reconcilian buscando el video por título exacto con `manage.py list` (1 unidad del bucket de búsqueda) antes de reintentar.
- **Token de app en Testing expira a los 7 días** → `doctor` avisa; la operación normal requiere publicar la app OAuth o reautorizar.
- **Fecha vencida por subida tardía** → `add` y `doctor` exigen fecha futura; `lead_hours` deja 24 h de margen; si aun así vence, el error es accionable.
- **Cambio de horario** → se calcula el offset por fecha, nunca se hardcodea `-08:00`.
- **Binario descargado de GitHub** → versión fijada y checksum verificado; no se usa `latest`.
- **Doble fuente si se edita el TOML después de registrar** → `add` es idempotente por `stem` y actualiza la fila existente; no se permite programar el mismo video dos veces.
- **Cuota** → la ruta programada no sube thumbnails ni playlist, así que no consume el pool de 10 000 unidades; `videos.insert` tiene bucket propio.

## Migration Plan

1. Agregar los dos campos al sidecar sin migrar archivos existentes: `load_sidecar` aplica los defaults cuando faltan.
2. Crear la SQLite vacía en un volumen gitignored; no hay datos previos que convertir.
3. Reautorizar OAuth con el scope reducido; el token viejo sigue sirviendo para `upload.py` hasta que se reemplace.
4. Instalar el binario fijado y verificar con `doctor` antes de programar el primer video.
5. Rollback: borrar el compose y dejar los sidecars; como `upload.py` ignora los campos nuevos, el flujo manual sigue funcionando sin cambios.

## Open Questions

Ninguna que cambie specs, enfoque o desglose de tareas. La decisión de añadir timer automático queda fuera de esta entrega por diseño, no pendiente.
