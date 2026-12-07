# Design: channel-sidecar-metadata

## Context

Ver `proposal.md`. Estado actual: `prefill.py` arma título/descripción/tags en memoria con web+Discord hardcodeados en el formato; `upload.py` recibe strings por CLI; `manage.py metadata` exige snippet completo pero se alimenta a mano desde la TUI; no hay archivo intermedio. Restricciones: videos viven en disco externo via symlink (`channel/videos → /mnt/Persist/...`), gitignored; solo stdlib en scripts Python (sin mustache externo); TUI Ink+bun invoca scripts por `Bun.spawn`.

## Goals / Non-Goals

**Goals:**
- Sidecar `.meta.toml` leído/escrito solo con stdlib (`tomllib` para leer, escritura manual simple).
- Herencia declarada por `inherits = "<padre>"` con resolución recursiva y detección de ciclos.
- Placeholders `{{var}}` con reemplazo manual (regex), sin dependencia mustache.

**Non-Goals:**
- Editor integrado en TUI (se edita en editor externo; TUI solo genera/muestra/ruta).
- IA/transcripción para `{{description}}` (queda marcador `[ESCRIBE AQUÍ...]`).
- Migración de videos ya subidos sin sidecar (se generan a demanda).

## Decisions

- **TOML para template y sidecar (misma forma)**: template `base.toml` + hijos por serie; hijo sobreescribe por merge profundo de tablas. Alternativa: frontmatter md — descartada porque usuario pidió TOML único.
- **Doble llave `{{x}}`**: evita choque con llaves simples de texto normal y con `str.format`; reemplazo con regex `\{\{\s*(\w+)\s*\}\}`. Alternativa `{x}` + `str.format` — descartada por escapes `{{}}` confusos.
- **Secciones `[video]` + `[description]` con `header/body/footer`**: el render final es `header + body + footer`; `body` default es el marcador de `{{description}}`. Alternativa: un solo string `description` — descartada porque dificulta mantener header/footer fijos por serie.
- **Seleccionables vía symlinks**: `templates/selectable/` con symlinks a los hijos (ej. `gameplay.toml → ../gameplay.toml`); el selector lista ese dir, así `base` nunca aparece aunque exista. Alternativa: filtrar por `inherits` en código — se hace también como defensa, pero symlinks dan la lista estable.
- **`--from-file` en upload/manage**: ambos leen el TOML, validan placeholders y mapean a snippet (tags string↔lista). Alternativa: pasar path suelto de descripción — descartada porque fragmenta de nuevo.

## Risks / Trade-offs

- [TOML escrito a mano puede romper parse] → `prefill --check` valida parse + placeholders antes de subir; mensajes en español Tijuana casual.
- [`.meta.toml` en disco externo no se commitea ni tiene backup del repo] → documentar que el backup es el del disco + opcional copiar a `projects/`; no forzar commit de videos.
- [`tomllib` solo lee (py3.11+), no escribe] → escritura con plantilla propia ordenada; tests comparan round-trip read-after-write.
- [Nombres con serie desconocida] → fallback a `base` + aviso.

## Migration Plan

1. Agregar `templates/base.toml` + hijos sin redes; actualizar `upload-defaults.md`.
2. Agregar `--from-file`/`--check` a scripts; TUI agrega menú sin quitar el flujo viejo.
3. Cuando el flujo nuevo esté verificado con 1 video privado, retirar web/Discord del prefill viejo.
4. Rollback: borrar templates/sidecars vuelve al prefill anterior (sin pérdida: YouTube ya publicado no cambia).
