# Tasks

## 1. Asegurar sidecar (lectura fresca + generación)

- [x] 1.1 Reemplazar la lectura inicial de `UploadForm` por `prefill.py <abspath-del-mp4>` y verificar que con toml existente el JSON trae `"from"` y el contenido del archivo (probar con un mp4 de `videos/exports/` con y sin toml).
- [x] 1.2 Agregar el paso de generación cuando falta el toml (reutilizar selector template + capítulos de una pantalla y `prefill.py --write` sin `--force`) y verificar que crea `<nombre>.meta.toml` junto al mp4 sin tocar nada existente.
- [x] 1.3 Extraer helpers compartidos (`ensureToml`, `openTomlInEditor`, `validateToml`) para `UploadForm` y `MetaGenForm` y verificar que `Generar metadata` sigue abriendo nvim y volviendo a `home` igual que antes.

## 2. nvim siempre + puerta de validación

- [x] 2.1 Abrir el toml en nvim vía `suspendTerminal` siempre tras asegurarlo (fallback `$EDITOR`/`vi`) y verificar que al salir vuelve al flujo y que Esc antes de editar no sube nada.
- [x] 2.2 Implementar la puerta de validación (`prefill.py --check` + límites `YT_LIMITS` sobre el JSON leído) y verificar que placeholders sin resolver y título/tags excedidos bloquean con mensaje que nombra el campo.
- [x] 2.3 Reemplazar el confirm por resumen readonly (archivo, título `n/100`, privacidad, path del toml) y quitar los textos viejos ("lo editado a mano manda", "como {form.privacy}"), verificando que no queda ningún `Alt+Enter` ni referencia al formulario en la ruta de subida.

## 3. Subida y verificación integral

- [x] 3.1 Cambiar el `run` a `upload.py <mp4> --from-file <toml>` siempre y verificar en seco que los args ya no incluyen `--title/--description/--tags/--privacy` (revisar el comando construido o log).
- [ ] 3.2 Recorrido manual con `mise run channel:pick`: video CON toml (abre nvim, respeta contenido, sube) y video SIN toml (genera, abre nvim, sube); verificar URL al final y que `git status` no lista `.meta.toml` como problema (están junto a videos, fuera del repo commiteable según `.gitignore`/criterio existente).
- [x] 3.3 Correr `openspec validate --change unificar-toml-nvim` y verificar que proposal, design, specs y tasks están en `done`.
