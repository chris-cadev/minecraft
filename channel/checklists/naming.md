# Nombres de archivos y series

## Patrón

`YYYY-MM-DD_serie_titulo-en-minusculas`

- Fecha = día de grabación, no de subida.
- Serie una de: `recopilacion`, `gameplay`, `tutorial`.
- Título corto, sin espacios (guiones), sin caracteres raros.
- El pipeline (`mise run channel:process -- RAW --serie S --titulo T`)
  genera este nombre solo desde `--fecha` (default: mtime del raw),
  `--serie` y `--titulo`; el nombre del raw no importa.

## Ejemplos

- `videos/raw/2026-12-06_recopilacion_caida-del-puente.mkv`
- `videos/projects/2026-12-06_recopilacion_caida-del-puente/`
- `videos/exports/2026-12-06_recopilacion_caida-del-puente.mp4`

## Series

- **recopilacion** — mejores momentos de varios días/directos. Thumbnail verde.
- **gameplay** — partida completa o sesión larga. Thumbnail cálida.
- **tutorial** — cómo entrar, comandos, Minecraft bonito. Thumbnail azul.
