# youtube-channel Specification

## Purpose

Presencia oficial en YouTube de Otro Server: estructura administrable, identidad visual lista para subir y textos operativos para crear y mantener el canal sin inflar el repo.

## Requirements

### Requirement: Estructura channel/ en el repo
El sistema SHALL proveer el directorio `channel/` con subdirectorios estables para brand, copy, checklists y videos (symlink).

#### Scenario: Layout administrable
- **WHEN** un operador abre la raíz del repo
- **THEN** existe `channel/` con `brand/`, `copy/`, `checklists/`, `videos` y `README.md` que explica qué va commiteado y qué no

#### Scenario: README distingue commiteado vs externo
- **WHEN** un operador lee `channel/README.md`
- **THEN** el documento indica que solo video va al disco externo y todo lo demás vive en `channel/`

### Requirement: Almacenamiento solo-video en disco externo vía symlink
El sistema SHALL almacenar video crudo y exports grandes fuera del repo en `/mnt/Persist/0_Projects/3_iTube/otro-server/` y exponerlo como `channel/videos`.

#### Scenario: Symlink resuelve al disco
- **WHEN** un operador lista `channel/videos`
- **THEN** es un symlink que resuelve a `/mnt/Persist/0_Projects/3_iTube/otro-server/`

#### Scenario: Estructura externa para video
- **WHEN** un operador abre el directorio externo
- **THEN** existen `raw/`, `projects/`, `exports/` y `README.md` mínimo que explica que ahí no va código ni brand final

#### Scenario: Videos nunca se commitea
- **WHEN** se ejecuta `git status`
- **THEN** `channel/videos` y su contenido no aparecen como cambios (gitignored), aunque el symlink mismo sí está versionado

### Requirement: Identidad profile lista para subir
El sistema SHALL proveer profile picture cuadrada PNG de 800x800 legible a 98px, derivada de la identidad del server.

#### Scenario: Profile cumple formato YouTube
- **WHEN** un operador abre `channel/brand/profile/`
- **THEN** existe `profile-800.png` de 800x800 PNG y una fuente editable, y se ve legible al reducir a tamaño circular pequeño

#### Scenario: Profile documenta su producción
- **WHEN** un operador quiere regenerar el profile
- **THEN** `channel/brand/profile/README.md` indica fuente, tipografía, colores y comando o pasos de exportación

### Requirement: Banner con zona segura de YouTube
El sistema SHALL proveer banner de 2560x1440 (JPG/PNG ≤6MB) con zona segura central legible en TV, desktop y móvil.

#### Scenario: Banner cumple medidas
- **WHEN** un operador abre `channel/brand/banner/`
- **THEN** existe `banner-2560x1440.png` (o `.jpg`) de 2560x1440 ≤6MB cuya información crítica cabe en la zona segura 1235x338 centrada

#### Scenario: Banner validado en recortes
- **WHEN** un operador revisa el banner
- **THEN** `channel/brand/banner/` incluye previsualizaciones o guía de recorte TV/desktop/móvil que demuestra que no se corta texto ni logo

### Requirement: Sistema de thumbnails para series
El sistema SHALL proveer plantillas de thumbnail 1280x720 (<2MB) para recopilaciones, gameplay y tutorial, con estilo consistente y texto mínimo.

#### Scenario: Plantillas por serie
- **WHEN** un operador abre `channel/brand/thumbnails/`
- **THEN** existen plantillas para `recopilacion`, `gameplay` y `tutorial` en 1280x720 con placeholders de título de 2-4 palabras y cara/logo

#### Scenario: Export de ejemplo válido
- **WHEN** un operador exporta un thumbnail desde la plantilla
- **THEN** el JPG/PNG resultante es 1280x720, pesa <2MB y el texto sigue legible al 10% de escala

### Requirement: Copy listo para formularios de YouTube
El sistema SHALL proveer textos en español listos para pegar: nombre, handle propuesto, About, links, keywords, y defaults de subida.

#### Scenario: Alta de canal sin redactar desde cero
- **WHEN** un operador crea el canal
- **THEN** `channel/copy/` contiene `channel-info.md` (nombre "Otro Server de Minecraft", handle propuesto + 2 alternos), `about-es.md` (≤1000 caracteres), `links.md` y `keywords.txt` listos para copiar

#### Scenario: Defaults de subida consistentes
- **WHEN** un operador sube un video
- **THEN** `channel/copy/upload-defaults.md` define plantilla de título, descripción base con links, tags, idioma español, visibilidad y declaración de audiencia, sin prometer monetización ni plazos

### Requirement: Checklist operativo y convenciones
El sistema SHALL proveer checklist paso a paso para alta, verificación y primer upload, más convención de nombres de archivos y series.

#### Scenario: Alta completada en orden
- **WHEN** un operador sigue `channel/checklists/alta-canal.md`
- **THEN** puede marcar crear canal, verificar por teléfono, subir profile/banner, completar About/links, y subir video privado de prueba, en ese orden

#### Scenario: Archivos con nombre predecible
- **WHEN** un operador guarda un video o proyecto nuevo
- **THEN** `channel/checklists/naming.md` define patrón `YYYY-MM-DD_serie_titulo` y el operador puede aplicarlo sin adivinar abreviaturas
