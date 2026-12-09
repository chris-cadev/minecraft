# Proposal: channel-sidecar-metadata

## Why

El prefill actual (`channel/scripts/prefill.py`) inyecta redes (web/Discord) que no queremos ahorita y genera título/descripción/tags solo en memoria del TUI al subir. No hay forma de revisar el texto antes de publicar ni de reutilizarlo para actualizar un video ya subido.

## What Changes

- Quitar los agregados automáticos de redes del prefill (web/Discord/Twitch fuera del default).
- Metadata por video como sidecar TOML junto al mp4: `exports/<nombre>.meta.toml` (title, description, tags, privacy, category).
- Templates TOML con herencia: `channel/copy/templates/base.toml` + uno por serie (`gameplay.toml`, `recopilacion.toml`, `tutorial.toml`) con `inherits = "base"`; campo ausente en hijo = se hereda del padre.
- Placeholders doble llave `{{titulo}}`, `{{serie}}`, `{{fecha}}`, `{{description}}`, `{{tags}}`; `prefill --check` falla si queda un `{{...}}` sin resolver.
- Nuevo flujo en `channel:pick`: `Generar metadata` (elige mp4 → elige template no-base → crea `.meta.toml` sin pisar existente) y `Subir / actualizar desde .toml` (`upload.py --from-file`, `manage.py metadata --from-file`).
- Selector de templates solo lista templates seleccionables (hijos), nunca `base`; seleccionables expuestos juntos vía symlinks para no revolver.

## Capabilities

### New Capabilities

- `channel-metadata`: sidecar TOML por video, templates con herencia y placeholders, generación / subida / actualización desde archivo.

### Modified Capabilities

(none — no hay spec existente de channel)

## Impact

- `channel/scripts/prefill.py`, `upload.py`, `manage.py` (nuevo flag `--from-file`).
- `channel/tui/src/index.tsx` (nueva entrada de menú + indicadores con/sin sidecar).
- `channel/copy/templates/*.toml` (nuevos) + `channel/copy/upload-defaults.md` (actualizar plantilla sin redes).
- Videos y `.meta.toml` viven en disco externo (`videos/exports/`), gitignored; templates sí se commitean.
