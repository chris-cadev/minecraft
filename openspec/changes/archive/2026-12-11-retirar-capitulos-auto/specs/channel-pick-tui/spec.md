# Spec Delta

## MODIFIED Requirements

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
