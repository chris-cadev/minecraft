# Proposal

## Why

Hoy subir un video exige estar frente a la TUI en el momento exacto: `upload.py` sube y termina, sin noción de fecha de publicación ni de estado persistente. El operador quiere decidir *cuándo se hace público* un video con varios días de anticipación, subirlo cuando tenga oportunidad y que el canal siga publicando aunque la máquina esté apagada. Además, conviene apoyar la subida en un binario maduro y de superficie pequeña en vez de ampliar el código que ya maneja OAuth en el repo.

## What Changes

- El `.meta.toml` junto al mp4 gana `publish_at` y `timezone` **dentro de `[video]`**, con `timezone = "America/Tijuana"` por defecto. `publish_at` vacío conserva el comportamiento actual (subir de inmediato como `private`).
- `prefill.py` escribe ambos campos al generar el sidecar y `meta.py::load_sidecar` los expone; `upload.py` y `manage.py` siguen ignorándolos sin cambios de comportamiento.
- Nuevo `channel/scripts/upload_queue.py` con `list --json`, `add --from-file`, `cancel`, `status`, `tick` y `doctor`. `add` guarda la intención en SQLite con `stem` como clave única; `tick` resuelve la zona horaria con `zoneinfo`, construye un `-metaJSON` con `publishAt` y `privacyStatus=private`, invoca `youtubeuploader` y registra `video_id` / `uploaded_at`.
- La subida resumable la hace `porjo/youtubeuploader`, binario Go fijado por versión y verificado por SHA-256, corriendo en un contenedor de un solo uso sobre la máquina de desarrollo. Sin puertos publicados, sin socket de Docker y sin daemon permanente; el disparo es un comando manual (`tick`) y un timer de host es opcional, no requisito.
- SQLite guarda solo estado (`status`, `video_id`, `uploaded_at`, `attempts`, `error`); el TOML sigue siendo la única fuente de intención legible por el humano.
- La TUI gana en Home `Programar / ver cola`, una lista filtrable con badges de estado, un menú con *Programar video*, *Subir pendientes ahora*, *Ver estado/logs* y *Cancelar*, y una ruta de confirmación que reutiliza `UploadForm` y muestra la fecha local ya resuelta a offset.
- Nuevos comandos `mise`: `channel:queue <subcomando>` y `channel:scheduler:start|stop|logs`.

## Capabilities

### New Capabilities

- `youtube-upload-schedule`: intención de programación en el sidecar, resolución de zona horaria a offset, cola persistente e idempotente, subida manual bajo demanda y publicación delegada a YouTube vía `publishAt`.

### Modified Capabilities

- `channel-metadata`: el sidecar por video pasa a incluir `publish_at` y `timezone` bajo `[video]`, con default `America/Tijuana`.
- `channel-pick-tui`: la TUI incorpora la vista de cola, la confirmación de programado y la acción de subir pendientes, manteniendo un solo `Select` activo por pantalla y la doble confirmación al cancelar.

## Impact

- Código: `channel/scripts/meta.py`, `prefill.py`, nuevo `upload_queue.py`, `channel/tui/src/index.tsx`, `components.tsx`, `toml.ts`, `mise.toml`, nuevo `channel/docker-compose.yml` y Dockerfile mínimo.
- Datos: nueva SQLite en un volumen del repo (gitignored), junto a los `.secrets/` existentes; ningún video ni token se mueve al repo.
- Dependencias: sin paquetes Python nuevos (`zoneinfo`, `tomllib`, `sqlite3` son stdlib). Se descarga el binario `youtubeuploader` con versión fijada y checksum verificado.
- Secretos: scopes OAuth se reducen a `youtube.upload` para la ruta programada; `client_secrets.json` y `request.token` se montan en runtime, nunca se commitean.
- Fuera de alcance: programar por horas fijas con daemon permanente, Thumbnails/playlists automáticas en la subida programada, publicar en otros idiomas y modificar `upload.py` o `manage.py`.
