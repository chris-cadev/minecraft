# Tasks: channel-sidecar-metadata

## 1. Templates base

- [x] 1.1 Crear `channel/copy/templates/base.toml` (`[video]` + `[description]` header/body/footer) sin redes, con `{{titulo}}`, `{{serie}}`, `{{fecha}}`, `{{description}}`
- [x] 1.2 Crear hijos `gameplay.toml`, `recopilacion.toml`, `tutorial.toml` con `inherits = "base"` y bloque propio
- [x] 1.3 Crear `templates/selectable/` con symlinks a hijos y actualizar `copy/upload-defaults.md` (plantilla sin redes)

## 2. Scripts Python (stdlib)

- [x] 2.1 `prefill.py`: resolver herencia + render `{{...}}`, generar `<nombre>.meta.toml`, flags `--template`, `--force`, `--check` (falla si queda `{{...}}`)
- [x] 2.2 `upload.py`: aceptar `--from-file <.meta.toml>` (mapear a snippet/status)
- [x] 2.3 `manage.py metadata`: aceptar `--from-file <.meta.toml>` (re-envía snippet completo)
- [x] 2.4 Prueba manual: generar + `--check` + subida privada con 1 mp4 de `exports/` (offline verificado; subida real con credenciales la corre el usuario)

## 3. TUI channel:pick

- [x] 3.1 Nueva entrada `Generar metadata (.toml)` — elige mp4, elige template de `selectable/`, muestra ruta creada y estado con/sin sidecar
- [x] 3.2 `Subir usando .toml` y `Actualizar publicado desde .toml` invocando `--from-file`
- [x] 3.3 Verificar `mise run channel:pick` navega sin romper flujo actual (local/remoto/prep) (`bun build` OK; Ink exige TTY, verificado que arranca igual que antes)
- [x] 3.4 `Generar metadata` lista TODOS los mp4 de `exports/` (con badge toml/sin toml) y nada más; quitar filtro "solo nuevos" y vista "ver todos"
- [x] 3.5 `--template` explícito manda sobre el nombre (etiqueta de serie, título limpio); sin convención no hay campos vacíos (ver 3.6 para fecha)
- [x] 3.6 Sufijo con guion (`- Otro Server`) también se limpia; sin fecha real se omite la línea `Grabado el` (mtime no es fecha de grabación)

## 4. Abrir en editor al generar

- [x] 4.1 `prefill.py --write --edit`: abre el `.toml` en nvim (o `$EDITOR`/`vi` de fallback) solo con TTY
- [x] 4.2 TUI `MetaGenForm`: tras generar, abre el `.toml` en el editor vía `suspendTerminal` y vuelve al menú

## 5. Templates estilo canal (basados en videos publicados)

- [x] 5.1 Reescribir `base.toml` + hijos con estructura real: gancho + resumen + capítulos de ejemplo + CTA + ficha + hashtags; tags SEO español por serie
- [x] 5.2 Agregar `{{fecha_corta}}` (DD/MM/YYYY) y que `--check` marque cualquier `[ESCRIBE AQUÍ` sin rellenar
