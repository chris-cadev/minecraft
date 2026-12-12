# Proposal

## Why

En la ruta de subida de `channel:pick`, la metadata del video tiene dos fuentes de verdad: el formulario custom de 4 pasos de la TUI y el `.meta.toml` junto al mp4. El formulario se pre-rellena sin leer el toml (bug: `prefill.py` recibe `file.name` en vez de `file.path`), y lo que se edita ahí se descarta en silencio cuando hay toml (`upload.py --from-file` ignora el formulario, incluyendo la privacidad elegida). Resultado: parece que "no toma el toml ya generado" y hay ediciones perdidas.

## What Changes

- `UploadForm` deja de tener formulario custom de título/descripción/tags/privacidad. El flujo pasa a ser: elegir video → asegurar `.meta.toml` → abrirlo en nvim **siempre** → validar → confirmar resumen de solo-lectura → subir.
- Si el toml existe se valida con `prefill.py --check` sin regenerar (nunca `--force` en esta ruta). Si falta, se genera una vez con el selector de template+capítulos existente y `prefill.py --write`.
- La validación de límites YouTube (100/5000/500) se mueve del `TextInput` a una puerta pre-subida que revisa el contenido del toml.
- La subida siempre es `upload.py --from-file`; la privacidad manda desde el toml.
- Se corrigen los textos engañosos del confirm ("lo editado a mano manda", "Subir usando .toml como {form.privacy}").
- Fuera de alcance: ruta de edición de publicados (`MetaAction`/`MetaFileAction`), selectores de paths, `process.py`.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `channel-upload`: el requirement de "formulario prellenado y editable cuyos valores se envían" cambia a "asegurar sidecar + editar en nvim + subir desde archivo".
- `channel-pick-tui`: la validación de límites YouTube deja de vivir en los formularios de subida y pasa a la puerta pre-subida sobre el toml.

## Impact

- Código: `channel/tui/src/index.tsx` (`UploadForm`); `channel/tui/src/components.tsx` solo si el `TextInput` multilínea queda sin uso (limpieza menor, opcional).
- Specs: deltas en `channel-upload` y `channel-pick-tui`.
- Sin cambios en `scripts/` salvo que la implementación lo pida (el backend `--from-file`/`--check` ya existe).
- Comportamiento visible: subir siempre abre nvim; ya no hay pasos de formulario en la subida.
