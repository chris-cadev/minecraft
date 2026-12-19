# Tasks

## 1. Binario fijado y contenedor

- [x] 1.1 Fijar `youtubeuploader` en `v1.26.0` con un script que descarga el tarball Linux amd64 y valida el SHA-256 contra `youtubeuploader_1.26.0_checksums.txt`, sin usar `latest`; verificar que el script falla si el checksum no coincide
- [x] 1.2 Crear `channel/Dockerfile` mínimo (non-root, solo CA certificates y el binario) y `channel/docker-compose.yml` sin puertos publicados, sin socket de Docker y con montajes rw de `videos/`, `.secrets/` y el volumen de estado; verificar con `docker compose -f channel/docker-compose.yml config` que no hay `ports:` ni `/var/run/docker.sock`
- [x] 1.3 Agregar en `mise.toml` las tareas `channel:queue` (pasa subcomandos) y `channel:scheduler:start|stop|logs`; verificar que `mise run channel:queue doctor` responde con el mensaje accionable cuando aún no está instalado el binario

## 2. Sidecar con intención de programación

- [x] 2.1 Extender `meta.py::dump_sidecar` para escribir `publish_at = ""` y `timezone = "America/Tijuana"` dentro de `[video]`; verificar que el TOML generado por `prefill.py --write --force` contiene ambos campos en esa sección
- [x] 2.2 Extender `meta.py::load_sidecar` para devolver `publish_at` y `timezone`, aplicando los defaults cuando faltan; verificar con una prueba que un sidecar viejo sin ambos campos se lee sin error y cae en `America/Tijuana` / sin programar
- [ ] 2.3 Confirmar que `upload.py --from-file` y `manage.py metadata --from-file` ignoran los campos nuevos; verificar con una subida privada de prueba que el comportamiento es idéntico al actual y que `git status` sigue limpio

## 3. Cola persistente y zona horaria

- [x] 3.1 Crear `channel/scripts/upload_queue.py` con el esquema local (clave por `stem`, ruta del mp4 y sidecar, fecha local, zona e ISO calculado, `status`, `video_id`, `uploaded_at`, `attempts`, `error`) y el volumen gitignored; verificar que `upload_queue.py list --json` devuelve `[]` con la cola vacía
- [x] 3.2 Implementar `add --from-file` idempotente: rechaza `publish_at` vacía o pasada, resuelve el offset con `zoneinfo` para la fecha concreta y actualiza la fila existente en vez de duplicar; verificar con pruebas que `2026-12-22 18:00` da `-08:00` y `2026-07-15 18:00` da `-07:00`, y que un segundo `add` no crea dos filas
- [x] 3.3 Implementar `cancel`, `status` y `doctor`; verificar que `doctor` nombra exactamente qué falta (binario, token o mp4) con un mensaje accionable y sin traceback, y que `cancel` elimina solo una fila pendiente
- [x] 3.4 Añadir `channel/scripts/test_queue.py` (stdlib `unittest`, sin deps nuevas) cubriendo defaults del sidecar, DST, idempotencia, fecha vencida y cancel; verificar que `pdm run python scripts/test_queue.py` pasa completo

## 4. Subida bajo demanda con estado

- [x] 4.1 Generar el `-metaJSON` temporal desde el sidecar con `publishAt` ISO y `privacyStatus=private`, forzando privacidad aunque el TOML diga otra cosa; verificar con una prueba que el JSON contiene ambos campos y que el archivo temporal se limpia al terminar
- [x] 4.2 Implementar `tick`: marca `uploading`, invoca el binario con `-filename` y `-metaJSON`, guarda el `video_id` devuelto y pasa a `uploaded`; verificar con un binario stub que la URL/ID queda registrado y que un segundo `tick` no vuelve a subir el mismo video
- [x] 4.3 Hacer que un fallo de red, cuota o auth deje la fila en `pending`/`failed` con el motivo visible y nunca en `uploaded`; verificar con un stub que falla que `upload_queue.py status` muestra el error y el video sigue pendiente
- [x] 4.4 Reconciliar al arrancar las filas colgadas en `uploading` buscando por título exacto con `manage.py list --json` antes de reintentar; verificar con una prueba que una fila colgada con el video ya en YouTube se marca como subida sin nueva subida

## 5. Integración en la TUI

- [x] 5.1 Ampliar `TomlInfo` en `toml.ts` con `publish_at` y `timezone`, y extender `validateToml` para rechazar fecha pasada o formato inválido; verificar que un sidecar con fecha vencida bloquea la confirmación con mensaje en español claro
- [x] 5.2 Agregar en `Home` la entrada `Programar / ver cola` y las pantallas `QueueList` / `QueueMenu` con badges de estado, filtro con `/`, atajos numéricos y un solo `Select` activo; verificar que la cola vacía explica cómo programar y que `mise run channel:pick` navega la nueva ruta sin errores de foco
- [x] 5.3 Extender `UploadForm` con `mode: 'queue'`: paso de fecha, confirmación con `22/12 18:00 · America/Tijuana (-08:00)` y aviso de privacidad `private`, reutilizando template, capítulos, nvim y la puerta de límites; verificar que la ruta normal de subida sigue idéntica y que la programada llama a `upload_queue.py add --from-file`
- [x] 5.4 Agregar `Subir pendientes ahora`, `Ver estado/logs` y `Cancelar` con doble confirmación en el menú de la cola; verificar con un video de prueba que se ve progreso, que los estados se actualizan y que cancelar pide confirmación dos veces
- [x] 5.5 Actualizar `channel/README.md` y `channel/AGENTS.md` con los nuevos comandos y el reparto TOML/SQLite/binario; verificar que los comandos documentados corren tal como están escritos

## 6. Verificación final

- [ ] 6.1 Correr un smoke end-to-end con un video privado de prueba: programar día/hora desde la TUI, `tick` manual y comprobar en YouTube Studio que el video queda con `publishAt` en la fecha local indicada
- [x] 6.2 Verificar que `git status --porcelain` no lista videos, `.secrets/`, la SQLite ni el binario descargado, y que no hay puertos ni socket de Docker en la configuración del compose
- [ ] 6.3 Verificar que `mise run channel:queue doctor`, `upload_queue.py list --json` y las pruebas de `test_queue.py` pasan en la máquina de desarrollo con `/mnt/Persist` montado

## Workflow follow-up

- Revisar los artefactos del change y, cuando estén aprobados, archivar `programar-subidas-youtube`.
