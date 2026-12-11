# video-pipeline Specification

## Purpose

Estandarizar el paso de `raw/` a `exports/` del canal: normalizar A/V para YouTube preservando la calidad del fuente y recortar tramos muertos (silencio O quietud), operable desde CLI (`mise`) y desde la TUI existente.

## Requirements

### Requirement: Preservación de calidad del fuente por defecto

El pipeline SHALL mantener resolución y framerate del archivo fuente salvo petición explícita de bajada, para no perder calidad (ej. 1440p60 se queda en 1440p60).

#### Scenario: Mantiene resolución origen sin flag
- **WHEN** se procesa `screenrecording-2026-12-04_14-04-49.mp4` (2560x1440, 60fps) sin `--height`
- **THEN** el MP4 en `exports/` reporta 2560x1440 y ~60fps vía ffprobe

#### Scenario: Bajada explícita solo con flag
- **WHEN** se invoca con `--height 1080`
- **THEN** la salida es 1920x1080 manteniendo aspecto y fps, y sin flag nunca se reduce

### Requirement: Normalización YouTube-ready

Cada salida SHALL ser H.264 `yuv420p` CFR, AAC 48 kHz estéreo, con normalización de loudness y `+faststart`, lista para subir sin re-encode manual.

#### Scenario: Salida válida para YouTube
- **WHEN** el pipeline completa un archivo
- **THEN** ffprobe muestra `codec_name=h264`, `pix_fmt=yuv420p`, audio `aac 48000Hz stereo`, y `qt-faststart` presente (ftyp/moov al inicio)

#### Scenario: Calidad alta tunable
- **WHEN** no se pasa `--crf`
- **THEN** se usa CRF 18; con `--crf 16|20` se respeta el valor dentro de 16-23 y queda registrado en el log

### Requirement: Detección y corte agresivo OR

El sistema SHALL detectar tramos de silencio y tramos de imagen congelada y cortar su unión (OR), con umbrales configurables, padding para no comer respiros y reporte de lo cortado.

#### Scenario: Corta silencio aunque haya movimiento
- **WHEN** hay ≥2s de silencio bajo -35 dB aunque el video se mueva
- **THEN** ese tramo se elimina salvo el padding de 0.3s en bordes

#### Scenario: Corta congelado aunque haya ruido
- **WHEN** el frame está congelado ≥2s aunque haya audio
- **THEN** ese tramo se elimina salvo el padding

#### Scenario: Conserva contenido vivo
- **WHEN** hay movimiento o voz/narración sobre imagen quieta corta (<2s)
- **THEN** el tramo se conserva completo sin corte

#### Scenario: Dry-run no escribe
- **WHEN** se corre con `--dry-run`
- **THEN** no se crea ni modifica ningún MP4 en `exports/` y se imprime la lista de intervalos a cortar con duración total ahorrada

### Requirement: Salida a exports según naming y raw inmutable

El pipeline SHALL escribir a `videos/exports/YYYY-MM-DD_serie_titulo.mp4`, nunca modificar `raw/`, y re-ejecuciones SHALL ser seguras (no sobreescribir sin `--force`).

#### Scenario: Renombre a naming.md
- **WHEN** el raw se llama `screenrecording-2026-12-04_14-04-49.mp4` y se indica serie `gameplay` + título
- **THEN** la salida es `2026-12-04_gameplay_<titulo>.mp4` y el raw original sigue intacto con mismo hash

#### Scenario: No sobreescribe sin force
- **WHEN** el destino ya existe y no se pasa `--force`
- **THEN** el comando falla con mensaje que nombra el archivo existente y la flag para reemplazarlo

#### Scenario: EDL y log de auditoría
- **WHEN** una corrida completa (o dry-run)
- **THEN** se guarda junto a la salida (o en stdout para dry-run) el EDL de intervalos cortados/conservados, parámetros CRF/height/thresholds y duración antes/después

### Requirement: Entrada CLI vía mise

El sistema SHALL exponer `mise run channel:process <raw> [--dry-run] [--crf N] [--height H] [--serie S] [--titulo T] [--force]` que procesa un archivo de `raw/` y devuelve código 0 con la ruta final o código !=0 con mensaje accionable.

#### Scenario: CLI procesa archivo nominal
- **WHEN** se corre `mise run channel:process channel/videos/raw/<f>.mp4 --serie gameplay --titulo prueba`
- **THEN** sale 0, imprime la ruta en `exports/` y ese archivo existe y es ffprobe-válido

#### Scenario: CLI falla accionable sin ffmpeg o sin raw
- **WHEN** falta ffmpeg/ffprobe o el raw no existe o el disco `/mnt/Persist` no está montado
- **THEN** sale !=0 con mensaje que nombra lo que falta y el comando o montaje a corregir

### Requirement: Entrada TUI Preparar raw

La TUI SHALL sumar en Home `Preparar raw -> exports/`, listar `raw/` con metadata (tamaño, duración, resolución), ejecutar el pipeline mostrando progreso y dejar el resultado seleccionable en el flujo existente `Subir video de exports/`.

#### Scenario: Flujo TUI completo
- **WHEN** el usuario entra a `Preparar raw`, elige el raw de 16 min y confirma
- **THEN** ve progreso durante el proceso, al terminar ve la ruta en `exports/` y ese archivo aparece después en la lista de `Subir video de exports/`

#### Scenario: TUI sin raws o con error
- **WHEN** `raw/` está vacío o el proceso falla
- **THEN** la TUI muestra mensaje que indica poner el mp4 en `videos/raw/` o el error del pipeline con opción de volver sin cerrar la app

### Requirement: Progreso de detección en fase única con minuto y ETA

Durante el análisis el sistema SHALL emitir a stderr líneas `progreso:` con una sola fase `analizando`, incluyendo porcentaje, minuto actual sobre duración total y ETA en segundos, de modo que CLI y TUI muestren avance continuo sin esperar al encode. El encode conserva su formato `progreso: N%` actual.

#### Scenario: Dry-run y corrida real reportan fase única con minuto y ETA
- **WHEN** se corre `process.py` (con o sin `--dry-run`) sobre un raw
- **THEN** stderr contiene líneas `progreso: analizando N% MM:SS/TT:TT ETA Ns` con N creciendo de 0 a 100 y el minuto avanzando con el análisis

#### Scenario: TUI muestra fase única sin cambiar protocolo
- **WHEN** la TUI ejecuta el pipeline desde `Preparar raw`
- **THEN** la pantalla de análisis muestra la línea recibida (ya filtra por prefijo `progreso:`) y el encode sigue mostrando `progreso: N%` como antes

#### Scenario: Detección no altera resultados
- **WHEN** se corre con el pase único activado
- **THEN** el EDL (cortes, keeps, ratio) es idéntico al del esquema anterior de dos pasadas para los mismos thresholds

### Requirement: Dependencia de progreso instalada y pineada

El pipeline SHALL declarar `better-ffmpeg-progress==7.1.0` como dependencia documentada y fallar con mensaje accionable (qué instalar) si no está disponible al correr `channel:process`.

#### Scenario: Falta la dependencia
- **WHEN** se corre `process.py` sin `better-ffmpeg-progress` instalado
- **THEN** sale !=0 con mensaje que indica el comando `pip install` exacto, sin traceback críptico

### Requirement: Log de ffmpeg fuera del repo

Cada corrida SHALL escribir el stderr de ffmpeg del pase de detección en `exports/<nombre>.ffmpeg.log` (disco externo, junto al EDL) y nunca en el repo; el log persiste como auditoría salvo que se pida lo contrario.

#### Scenario: Log junto a la salida
- **WHEN** se completa (o falla) una corrida sobre un raw
- **THEN** existe `exports/<nombre>.ffmpeg.log` con el stderr de detección y `git status --porcelain` no lista ese archivo
