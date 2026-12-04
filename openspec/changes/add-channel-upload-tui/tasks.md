# Tasks

## 1. Auth y base

- [x] 1.1 Escribir `channel/checklists/api-setup.md` (crear proyecto GCP, habilitar YouTube Data API v3, consentimiento, OAuth client Desktop, descargar `client_secrets.json` a `channel/.secrets/`) y verificar que un tercero puede seguirlo sin adivinar pasos
- [x] 1.2 Agregar `channel/.secrets/` (+ `*.token.json`) al `.gitignore` y verificar con `git status --porcelain` que un `client_secrets.json` de prueba no aparece
- [x] 1.3 Implementar `channel/scripts/auth.py` (OAuth scope `youtube`, guarda token host-only, reusa si válido, error claro si falta el secreto) y verificar corriendo `mise run channel:auth` hasta obtener token guardado fuera del repo-trackeo
- [x] 1.4 Agregar mise tasks `channel:auth` y `channel:pick` en `mise.toml` (patrón `run = "bash ..."` como las existentes) y verificar con `mise tasks | grep channel`

## 2. Backend upload (python)

- [x] 2.1 Implementar `channel/scripts/upload.py` (resumable upload, título/descripción/tags/privacidad por args, reintentos, imprime URL final) y verificar con subida real en Privado de un mp4 chico y `videos.list` que existe
- [x] 2.2 Conectar prefill de metadata (`naming.md` → título `[SERIE]`, `upload-defaults.md` + `links.md` → descripción/tags) y verificar que el video subido muestra título, descripción con links y tags base sin edición manual

## 3. Backend manage (python)

- [x] 3.1 Implementar `channel/scripts/manage.py list` (videos propios: título, fecha, privacidad, views, paginado 50/pág) y verificar contra el canal real `@OtroServerMC`
- [x] 3.2 Implementar `manage.py privacy` y `manage.py metadata` (lee snippet, modifica campo, re-envía completo) y verificar cambiando privacidad de ida y vuelta y corrigiendo un título sin perder la descripción
- [x] 3.3 Implementar `manage.py thumbnail` (valida 1280x720 <2MB local antes de enviar) y `manage.py delete` (doble confirmación tecleada) y verificar subiendo un thumb de `brand/thumbnails/` y borrando solo un video de prueba

## 4. TUI Ink + bun

- [x] 4.1 Scaffoldear `channel/tui/` (bun + Ink, `node_modules/` gitignored) con pantalla de inicio local/remoto y verificar con `bun install && bun run` que abre sin errores
- [x] 4.2 Vista local: lista de `exports/` con fecha, duración (ffprobe), peso y resolución + mensaje guía si vacío, y verificar con un mp4 de prueba y con `exports/` vacío
- [x] 4.3 Formularios de subida (título prefill, descripción, tags, privacidad) + confirmación con resumen + progreso, invocando a `upload.py` como subproceso, y verificar subida Privado de punta a punta desde la TUI
- [x] 4.4 Vista remota: lista del canal + submenú por video (privacidad, editar metadata, thumbnail, borrar con doble confirmación), invocando a `manage.py`, y verificar cada acción contra el canal real

## 5. Integración y cierre

- [x] 5.1 Documentar en `channel/AGENTS.md` (mapa tui/scripts, comandos `channel:auth`/`channel:pick`, regla de secretos) y verificar que un agente nuevo ubica cada pieza solo con ese archivo
- [x] 5.2 Prueba e2e completa (auth → pick local → upload Privado → manage remoto → privacidad → borrar prueba) y `openspec validate` del change sin errores
