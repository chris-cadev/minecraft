# Tasks

## 1. TextInput con cursor

- [x] 1.1 Reescribir `TextInput` en `channel/tui/src/components.tsx` con estado `{text, cursor}` (insertar/borrar en cursor, flechas + Home/End, pegado en cursor, render del cursor) y verificar `bun build` limpio
- [x] 1.2 Agregar borrado por palabra (Alt+Backspace) y verificar con pty que borra la palabra anterior al cursor en un campo con varias palabras
- [x] 1.3 Verificar por pty que los campos de una línea existentes (título/tags/path) conservan Enter=enviar y Esc=volver sin regresión

## 2. Modo multilínea + descripciones

- [x] 2.1 Agregar prop `multiline` (`Enter`=salto, `Up/Down`=navegar líneas con goal column, envío con Alt+Enter y fallback documentado tras test pty) y verificar con pty la secuencia real que llega a Ink
- [x] 2.2 Usar modo multilínea en descripciones de `UploadForm` y `MetaAction` (quitar `slice(0,200)`, mostrar saltos, confirm con preview real) y verificar pty de extremo a extremo hasta el `--dry-run`/confirm sin subir
- [x] 2.3 Verificar que `upload.py`/`manage.py` reciben `\n` intactos (prueba con descripción de 3 líneas por CLI directo, sin publicar: `--privacy private` o solo prefill/parse) y `git status --porcelain` limpio de artefactos
