# channel-upload Specification

## Purpose

Subir videos de Otro Server a YouTube desde terminal con metadata consistente, usando los defaults de channel/copy y mostrando progreso y resultado sin pasar por el browser.

## Requirements

### Requirement: Picker local con metadata
El sistema SHALL listar los archivos subibles de `videos/exports/` mostrando por cada uno fecha de creación, duración, peso y resolución, y permitir elegir uno.

#### Scenario: Lista con metadata completa
- **WHEN** el operador abre el flujo de subida
- **THEN** ve cada `.mp4` de `exports/` con su fecha de creación, duración (ffprobe), peso y resolución

#### Scenario: Exports vacío
- **WHEN** `exports/` no contiene videos
- **THEN** el sistema muestra un mensaje que indica dónde poner los renders (`videos/exports/`) en vez de una lista vacía

### Requirement: Formulario prellenado desde convenciones
El sistema SHALL prellenar el título según `naming.md` (`[SERIE] ... | Otro Server`), la descripción con la plantilla de `upload-defaults.md` y los tags base, permitiendo editar todo antes de subir.

#### Scenario: Prefill correcto
- **WHEN** el operador elige `2026-12-06_recopilacion_caida-del-puente.mp4`
- **THEN** el título sugiere `[RECOPILACIÓN] Caida Del Puente | Otro Server` y la descripción incluye los links de `links.md`

#### Scenario: Edición libre antes de subir
- **WHEN** el operador modifica título, descripción, tags o privacidad en el formulario
- **THEN** esos valores son los que se envían a YouTube, sin re-escribir nada a mano en el browser

### Requirement: Confirmación y progreso de subida
El sistema SHALL pedir confirmación explícita antes de subir y mostrar progreso durante la subida y la URL del video al terminar.

#### Scenario: Confirmación previa
- **WHEN** el operador confirma el formulario
- **THEN** el sistema muestra un resumen (archivo, título, privacidad, peso estimado) y solo sube tras confirmar

#### Scenario: Subida exitosa con URL
- **WHEN** la subida a YouTube termina sin error
- **THEN** el sistema muestra la URL del video (privado o no listado según lo elegido)

#### Scenario: Fallo de subida visible
- **WHEN** la API rechaza la subida (cuota, red, auth expirado)
- **THEN** el sistema muestra el motivo en claro y no marca nada como subido

### Requirement: Auth OAuth única de alcance completo
El sistema SHALL autenticar una sola vez con scope `youtube` (válido para subir y gestionar) y guardar el token solo en la máquina, nunca en el repo.

#### Scenario: Primer login con browser
- **WHEN** no hay token guardado y el operador corre el auth
- **THEN** el sistema abre el flujo OAuth de Google y guarda el token en path host-only documentado

#### Scenario: Token reutilizado sin re-login
- **WHEN** ya existe un token válido
- **THEN** subir no pide login de nuevo

#### Scenario: Secretos fuera del repo
- **WHEN** se revisa `git status`
- **THEN** ni `client_secrets.json` ni el token aparecen como cambios (gitignored)
