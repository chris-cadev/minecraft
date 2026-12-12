# Spec Delta

## MODIFIED Requirements

### Requirement: Formulario prellenado desde convenciones

El sistema SHALL asegurar el sidecar `exports/<nombre>.meta.toml` al subir: si existe lo lee (título, descripción, tags, privacidad) como única fuente; si falta lo genera una vez con `prefill.py --write` (selector de template + capítulos) sin sobrescribir nada existente. Después de asegurado, el sistema SHALL abrirlo en nvim (o `$EDITOR`/`vi`) siempre antes de subir, y la subida SHALL usar `upload.py --from-file` con ese archivo.

#### Scenario: Prefill correcto

- **WHEN** el operador elige `2026-12-06_recopilacion_caida-del-puente.mp4` sin `.meta.toml`
- **THEN** el toml generado sugiere `[RECOPILACIÓN] Caida Del Puente | Otro Server` y la descripción incluye los links de `links.md`

#### Scenario: Edición libre antes de subir

- **WHEN** el operador modifica título, descripción, tags o privacidad en nvim antes de subir
- **THEN** esos valores (leídos del `.meta.toml`) son los que se envían a YouTube, sin re-escribir nada a mano en el browser

#### Scenario: Subida con toml existente lo usa y lo abre en nvim

- **WHEN** el operador elige un mp4 que ya tiene `.meta.toml`
- **THEN** el sistema no regenera nada, abre el toml en nvim, y al confirmar sube con `--from-file` (título, descripción, tags, privacidad y categoría del archivo)

#### Scenario: Subida sin toml lo genera una vez

- **WHEN** el operador elige un mp4 sin `.meta.toml`
- **THEN** el sistema lo genera desde el template de su serie (sin `--force`), lo abre en nvim, y sube con `--from-file`

#### Scenario: Toml con placeholders bloquea antes de subir

- **WHEN** el toml aún contiene `{{...}}` o el marcador `[ESCRIBE AQUÍ` al salir del editor
- **THEN** el sistema no avanza al confirm y muestra qué placeholder falta, sin llamar a la API

### Requirement: Confirmación y progreso de subida

El sistema SHALL pedir confirmación explícita antes de subir mostrando un resumen de solo-lectura leído del `.meta.toml` (archivo, título con `n/100`, privacidad, tags, path del toml usado), y mostrar progreso durante la subida y la URL del video al terminar.

#### Scenario: Confirmación previa

- **WHEN** el operador termina la edición en nvim y el toml es válido
- **THEN** el sistema muestra un resumen (archivo, título, privacidad, peso estimado, path del toml) y solo sube tras confirmar

#### Scenario: Subida exitosa con URL

- **WHEN** la subida a YouTube termina sin error
- **THEN** el sistema muestra la URL del video (privado o no listado según el toml)

#### Scenario: Fallo de subida visible

- **WHEN** la API rechaza la subida (cuota, red, auth expirado)
- **THEN** el sistema muestra el motivo en claro y no marca nada como subido
