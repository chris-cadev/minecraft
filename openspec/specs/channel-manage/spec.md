# channel-manage Specification

## Purpose

Gestionar los videos ya publicados del canal desde terminal: ver qué hay, cambiar privacidad, corregir metadata, subir thumbnails y borrar con seguridad.

## Requirements

### Requirement: Lista remota del canal
El sistema SHALL listar los videos propios del canal mostrando título, fecha de publicación, privacidad y vistas, y permitir elegir uno para actuar.

#### Scenario: Lista con estado del canal
- **WHEN** el operador abre la vista remota
- **THEN** ve cada video con título, fecha, privacidad (público/no listado/privado) y conteo de views

### Requirement: Cambio de privacidad
El sistema SHALL permitir cambiar la privacidad del video elegido entre público, no listado y privado, con confirmación.

#### Scenario: Pasar a privado
- **WHEN** el operador elige un video público y confirma "privado"
- **THEN** el video queda en privado y la lista refleja el nuevo estado

### Requirement: Edición de metadata con snippet completo
El sistema SHALL permitir editar título, descripción y tags re-enviando el snippet completo a la API (YouTube no acepta patch parcial), mostrando los valores actuales como punto de partida.

#### Scenario: Corregir título sin perder descripción
- **WHEN** el operador cambia solo el título
- **THEN** la descripción, tags y categoría actuales se re-envían intactos y solo el título cambia en YouTube

### Requirement: Subida de thumbnail
El sistema SHALL permitir subir una imagen como thumbnail del video elegido, validando formato YouTube antes de enviar.

#### Scenario: Thumbnail válido
- **WHEN** el operador indica un PNG/JPG 1280x720 menor a 2MB
- **THEN** el sistema lo asigna como thumbnail del video y confirma visualmente

#### Scenario: Thumbnail inválido rechazado localmente
- **WHEN** el archivo no es 1280x720 o pesa más de 2MB
- **THEN** el sistema lo rechaza con el motivo antes de llamar a la API

### Requirement: Borrado con doble confirmación
El sistema SHALL exigir doble confirmación explícita (incluyendo teclear o re-confirmar) antes de borrar un video, por ser irreversible.

#### Scenario: Borrado confirmado dos veces
- **WHEN** el operador confirma dos veces el borrado
- **THEN** el video se elimina y la lista remota ya no lo muestra

#### Scenario: Borrado cancelado a la mitad
- **WHEN** el operador cancela en la primera o segunda confirmación
- **THEN** nada se borra y el video sigue intacto

### Requirement: Errores de API visibles
El sistema SHALL mostrar en claro cualquier fallo de la API (auth expirado, cuota agotada, video no encontrado) sin dejar la TUI en estado inconsistente.

#### Scenario: Token expirado en vista remota
- **WHEN** la API responde auth inválido
- **THEN** el sistema indica que hay que re-correr el auth y no muestra datos falsos
