# channel-metadata Specification

## Purpose

Permite definir título, descripción, tags y privacidad de cada video en un archivo TOML junto al mp4, generado desde templates por serie, para revisarlo antes de subir y reutilizarlo al actualizar.

## Requirements

### Requirement: Sidecar TOML por video

El sistema SHALL guardar la metadata de cada video en `exports/<nombre>.meta.toml` junto al mp4, con campos title, description, tags, privacy y category.

#### Scenario: Generar sidecar nuevo

- **WHEN** el usuario genera metadata para un mp4 sin `.meta.toml`
- **THEN** el sistema crea `<nombre>.meta.toml` renderizado desde el template de su serie sin redes por defecto.

#### Scenario: No pisar sidecar existente

- **WHEN** ya existe `<nombre>.meta.toml`
- **THEN** el sistema no lo sobrescribe y avisa, salvo flag `--force` explícito.

### Requirement: Templates TOML con herencia

El sistema SHALL resolver templates en `channel/copy/templates/` donde cada template de serie declara `inherits` y hereda campos ausentes del padre; solo templates no-base son seleccionables.

#### Scenario: Herencia de campo ausente

- **WHEN** `gameplay.toml` declara `inherits = "base"` y omite `privacy`
- **THEN** el valor usado es el de `base.toml`.

#### Scenario: Selector oculta base

- **WHEN** el usuario abre el selector de templates en `channel:pick`
- **THEN** solo ve templates seleccionables (hijos/symlinks), nunca `base`.

### Requirement: Placeholders doble llave

El sistema SHALL soportar `{{titulo}}`, `{{serie}}`, `{{fecha}}`, `{{description}}` y fallar en `prefill --check` si queda algún `{{...}}` sin resolver.

#### Scenario: Placeholder sin resolver

- **WHEN** la descripción renderizada aún contiene `{{...}}`
- **THEN** `prefill --check` falla con el nombre del placeholder y no se sube.

### Requirement: Apertura en editor al generar

El sistema SHALL abrir el `.meta.toml` recién generado en nvim, o en `$EDITOR`/`vi` como fallback, cuando se genera desde terminal con TTY o desde la TUI.

#### Scenario: Editar tras generar en terminal

- **WHEN** el usuario corre `prefill.py ARCHIVO.mp4 --write --edit` en una terminal
- **THEN** el sistema abre el `.meta.toml` en nvim (si está instalado) o en `$EDITOR`/`vi`.

#### Scenario: Editar tras generar en TUI

- **WHEN** la TUI genera un `.meta.toml` nuevo
- **THEN** la TUI abre el archivo en el editor (nvim si existe, si no `$EDITOR`/`vi`) y al salir del editor vuelve al menú sin perder estado.

### Requirement: Template explícito manda sobre el nombre

El sistema SHALL usar la serie del `--template` explícito (no la del nombre) para etiqueta y defaults, limpiar títulos de nombres sin convención (quita `[tags]`, sufijos `| ...` y `- ...`, corridos de dígitos) y omitir la línea `Grabado el ...` cuando el nombre no trae fecha real (el mtime no es fecha de grabación).

#### Scenario: Template explícito con nombre legacy

- **WHEN** se genera con `--template gameplay` un mp4 cuyo nombre no sigue la convención
- **THEN** la etiqueta es `GAMEPLAY`, el título sale limpio sin corchetes/pipes/guiones-sufijo ni dígitos.

#### Scenario: Fecha desconocida se omite, no se inventa

- **WHEN** el nombre no trae fecha (legacy) y solo existe el mtime del archivo
- **THEN** la línea `Grabado el ...` se omite del footer en vez de publicar una fecha que no es la de grabación.

### Requirement: Subir y actualizar desde archivo

El sistema SHALL aceptar `--from-file <.meta.toml>` en `upload.py` y `manage.py metadata` para subir un video nuevo o actualizar uno publicado con el contenido del archivo.

#### Scenario: Actualizar publicado desde archivo editado

- **WHEN** el usuario edita el `.meta.toml` y corre actualizar con `--from-file`
- **THEN** el video publicado refleja título, descripción y tags del archivo.
