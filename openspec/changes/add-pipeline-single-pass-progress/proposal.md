# Proposal

## Why

El análisis de `channel/scripts/process.py` corre en dos pasadas (silencios, congelados) con progreso que llega en ráfagas y se estaciona en 99%, sin minuto actual ni ETA. Además cada corrida instala cero dependencias por decisión previa, pero el usuario prefiere adoptar `better-ffmpeg-progress` por su barra/ETA y manejo probado del progreso.

## What Changes

- Detección en un solo pase ffmpeg (`-vf freezedetect` + `-af silencedetect` juntos, `-f null -`): una fase `analizando`, un solo decode de video. El EDL y la unión OR no cambian.
- Progreso vía `better-ffmpeg-progress` (`quiet=True` + callbacks): líneas `progreso: analizando N% MM:SS/TT:TT ETA Ns` que la TUI ya consume por prefijo, con minuto actual y ETA por velocidad.
- Intervalos `silence_*/freeze_*` parseados del log que la lib escribe en ruta explícita (`exports/<nombre>.ffmpeg.log`, nunca en el repo).
- Nueva dependencia pip pineada (`better-ffmpeg-progress==7.1.0`, arrastra `rich`); documentada en el README del pipeline con comando de instalación.

## Capabilities

### New Capabilities

- Ninguna.

### Modified Capabilities

- `video-pipeline`: la detección pasa de dos pasadas a una sola fase; el progreso incluye minuto actual y ETA; el runtime requiere `better-ffmpeg-progress` instalado. Delta sobre los changes base (`add-video-pipeline-raw-exports`, `add-pipeline-detect-progress`, aún sin archivar/sync); mismo path `specs/video-pipeline/spec.md` con requisitos aditivos y modificados.

## Impact

- Afecta: `channel/scripts/process.py` (detección + progreso vía lib), `channel/tui/src/index.tsx` (texto de fase "Analizando…" — sin cambio de protocolo), docs del pipeline (instalación pip).
- Sin cambios al EDL, naming, corte/normalización, `upload.py`/`manage.py`, ni tasks de mise (mismo `channel:process`).
- Riesgo: dependencia nueva con dueño único y árbol `rich`; mitigado con pin de versión y log fuera del repo.
