# Proposal

## Why

Subir videos hoy es manual (YouTube Studio en browser, metadata re-escrita a mano) y no hay camino de vuelta desde terminal: cambiar privacidad o corregir un título exige volver al browser. Con el canal ya creado (`@OtroServerMC`), hace falta operar subidas y gestión desde el repo con los defaults de `channel/copy/`.

## What Changes

- TUI con Ink (React) + bun en `channel/tui/`: dos vistas, local y remota.
  - Local: lista `videos/exports/` con fecha de creación, duración (ffprobe), peso y resolución; selección simple; formulario de título (prefill `[SERIE] ...` según `naming.md`), descripción (plantilla de `upload-defaults.md`), tags y privacidad; confirmación y progreso de subida.
  - Remota: lista videos del canal (título, fecha, privacidad, views); al elegir uno: cambiar privacidad, editar título/descripción/tags, subir thumbnail, borrar (doble confirmación).
- Backend python en `channel/scripts/`: `auth.py` (OAuth una vez, scope `youtube` completo para que sirva a ambos caminos, token solo en máquina), `upload.py` (resumable upload a Data API v3), `manage.py` (list/update/delete/thumbnails.set). La TUI los invoca como subprocesos.
- Mise tasks: `channel:auth` (login OAuth), `channel:pick` (abre la TUI; `channel:upload` como alias del flujo de subida).
- Guía de Google Cloud en `channel/checklists/api-setup.md`: crear proyecto, habilitar YouTube Data API v3, OAuth client Desktop, descargar `client_secrets.json` (host-only, nunca se commitea). Si ya existe client, se reutiliza.
- Borrado fuera del MVP por defecto salvo doble confirmación explícita (queda implementado pero exige confirmación tecleada).

## Capabilities

### New Capabilities

- `channel-upload`: picker local de `videos/exports/` con metadata (fecha, duración, peso, resolución) y subida a YouTube vía Data API v3 con metadata de `channel/copy/`, progreso y confirmación previa.
- `channel-manage`: gestión remota del canal — listar videos propios, cambiar privacidad, editar título/descripción/tags (re-enviando snippet completo), subir thumbnail y borrar con doble confirmación.

### Modified Capabilities

- Ninguna. No cambian REQUIREMENTS de specs existentes (`www-site`, whitelist, etc.).

## Impact

- Nuevo `channel/tui/` (bun + Ink, `node_modules/` gitignored) y `channel/scripts/*.py` (solo stdlib + `google-api-python-client` + `google-auth-oauthlib`).
- Nuevas mise tasks `channel:auth`, `channel:pick` (`channel:upload` alias); patrón igual que las existentes (`run = "bash ..."` / script).
- Nuevo secreto host-only (`client_secrets.json` + token OAuth, mismo tratamiento que `.env` y `www/.cloudflare/`); nada de eso se commitea.
- Sin cambios a `server/`, `www/`, ni al canal en sí. Cuota API: upload ~1600 u, list 1 u, update/delete/thumbnail 50 u — dentro del default diario.
