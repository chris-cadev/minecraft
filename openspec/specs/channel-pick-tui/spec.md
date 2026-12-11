# channel-pick-tui Specification

## Purpose

Mejora observable de la TUI channel:pick para elegir, validar y subir videos de YouTube con listas legibles, formularios con límites visibles y progreso claro.

## Requirements

### Requirement: Tema y navegación consistente
La TUI SHALL mostrar breadcrumb de pantalla, header con divisor y ayuda de teclas uniforme en listas y formularios, usando acento verde marca y colores semánticos.

#### Scenario: Breadcrumb visible
- **WHEN** el usuario está en confirmar subida
- **THEN** ve `home > subir > confirmar` y la ayuda `↑↓ elegir · Enter confirmar · Esc volver`.

#### Scenario: Truncado al ancho
- **WHEN** la terminal mide 80 columnas y el nombre del video es largo
- **THEN** la lista trunca el nombre con `…` sin romper el layout a dos líneas.

### Requirement: Listas legibles con filtro
Las listas de exports/raw/remoto SHALL renderizar cada item en dos líneas (título + meta dim), con badge de estado y filtro por substring, manteniendo Enter/Esc.

#### Scenario: Badge toml visible
- **WHEN** el usuario abre `Subir video de exports/`
- **THEN** cada fila muestra `[toml]` en verde o `[sin toml]` en amarillo junto al nombre, tamaño, duración y fecha.

#### Scenario: Filtrar con /
- **WHEN** el usuario pulsa `/` y escribe `gameplay`
- **THEN** la lista muestra solo items cuyo nombre contiene `gameplay` y `Esc` limpia el filtro.

#### Scenario: Atajos numéricos
- **WHEN** la lista muestra menos de 9 items visibles
- **THEN** pulsar `1`-`9` selecciona el item correspondiente como Enter.

### Requirement: Validación de límites YouTube
Los formularios SHALL mostrar contador `n/límite` para título (100), descripción (5000) y tags (500 en conjunto), y bloquear el avance con mensaje accionable al exceder.

#### Scenario: Título excedido bloquea
- **WHEN** el usuario intenta confirmar un título de 120 caracteres
- **THEN** ve `Título 120/100: recorta 20 caracteres` y no avanza a confirmar.

#### Scenario: Tags excedidos avisan
- **WHEN** los tags suman más de 500 caracteres
- **THEN** el formulario muestra el exceso y sugiere quitar tags antes de subir.

### Requirement: Progreso de subida y procesado
La TUI SHALL mostrar barra de progreso porcentual durante upload y `process.py`, derivada de líneas `progreso:` del backend, sin ocultar errores finales.

#### Scenario: Barra durante subida
- **WHEN** el backend emite `progreso: 42%`
- **THEN** la pantalla muestra `██████░░░░ 42%` más la última línea de estado.

#### Scenario: Error visible al fallar
- **WHEN** `upload.py` sale con código distinto de cero
- **THEN** la pantalla muestra `Error:` + stderr recortado y opción `Enter para seguir`.

### Requirement: Metadata en una sola pantalla
`MetaGenForm` SHALL ofrecer template + capítulos (resolve/txt/sin) en un solo paso antes de generar, con `Desde export de Resolve (.edl/.csv)` como primera opción (fuente prioritaria), y seguir abriendo el editor externo al terminar. La opción `auto` ya no se ofrece.

#### Scenario: Generar con capítulos auto
- **WHEN** se intenta la vía automática anterior (comando o flujo viejo con `auto`)
- **THEN** el sistema no detecta y devuelve error accionable que dirige al `.csv` de Resolve en vez de generar capítulos.

#### Scenario: Generar desde export de Resolve (prioritaria)
- **WHEN** el usuario elige template `gameplay` y `Desde export de Resolve (.edl/.csv)` con el path del `.csv`
- **THEN** se genera el `.toml` con esos capítulos y se abre en nvim; al salir vuelve a `home` con mensaje `Listo:`.

#### Scenario: Auto ya no se ofrece
- **WHEN** el usuario abre las opciones de capítulos en `Generar metadata`
- **THEN** no existe la opción `Automáticos del video` ni el paso de contexto `about`; solo `Desde export de Resolve (.edl/.csv)`, `Desde archivo .txt` y `Sin capítulos`.

### Requirement: Confirmaciones seguras
Las acciones destructivas SHALL mantener doble confirmación y las subidas un resumen recortado (título, privacidad, tamaño, fuente toml/form).

#### Scenario: Borrar pide ID
- **WHEN** el usuario elige borrar un video remoto
- **THEN** debe escribir el video ID exacto en el segundo paso o la acción se cancela sin borrar nada.

### Requirement: Títulos y copy en español claro
La TUI y los `--help` SHALL usar español Tijuana casual sin jerga interna: sin `difusa`, `VLM`, `dry-run` crudo ni tecnicismos en etiquetas visibles; `pisar/sobreescribe` se unifican a `sobrescribir`; los títulos generados SHALL seguir `[SERIE] Título 2–4 palabras | Otro Server`.

#### Scenario: Sin jerga en capítulos
- **WHEN** el usuario abre opciones de capítulos
- **THEN** ve `Desde export de Resolve (.edl/.csv)`, `Desde archivo .txt` y `Sin capítulos` (sin mencionar lógica difusa ni VLM).

#### Scenario: Sobrescribir consistente
- **WHEN** ya existe `.meta.toml` o MP4 destino
- **THEN** el mensaje dice `ya existe … ¿sobrescribir?` y el botón `Sobrescribir`, nunca `pisar` ni `force` crudo.

#### Scenario: Título válido sugerido
- **WHEN** se genera metadata para `2026-12-06_recopilacion_caida-del-puente`
- **THEN** el título sugerido es `[RECOPILACIÓN] Caída Del Puente | Otro Server` (2–4 palabras, sin slug con guiones ni palabras como `difusa`, `overwrite`, `VLM`).
