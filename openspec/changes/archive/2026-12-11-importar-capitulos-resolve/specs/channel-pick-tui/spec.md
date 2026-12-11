# Spec Delta

## MODIFIED Requirements

### Requirement: Metadata en una sola pantalla

`MetaGenForm` SHALL ofrecer template + capítulos (auto/txt/resolve/sin) en un solo paso antes de generar, y seguir abriendo el editor externo al terminar.

#### Scenario: Generar con capítulos auto

- **WHEN** el usuario elige template `gameplay` y capítulos `auto`
- **THEN** se genera el `.toml` con capítulos del video y se abre en nvim; al salir vuelve a `home` con mensaje `Listo:`.

#### Scenario: Generar desde export de Resolve

- **WHEN** el usuario elige `Desde export de Resolve (.edl/.csv)` y da el path del `.edl` o `.csv`
- **THEN** se genera el `.toml` con esos capítulos (misma traza/ruta que `txt`) e igual apertura en nvim y mensaje `Listo:`; un solo Select activo a la vez y validaciones existentes intactas.

### Requirement: Títulos y copy en español claro

La TUI y los `--help` SHALL usar español Tijuana casual sin jerga interna: sin `difusa`, `VLM`, `dry-run` crudo ni tecnicismos en etiquetas visibles; `pisar/sobreescribe` se unifican a `sobrescribir`; los títulos generados SHALL seguir `[SERIE] Título 2–4 palabras | Otro Server`.

#### Scenario: Sin jerga en capítulos

- **WHEN** el usuario abre opciones de capítulos
- **THEN** ve `Automáticos del video`, `Desde archivo .txt`, `Desde export de Resolve (.edl/.csv)` y `Sin capítulos` (sin mencionar lógica difusa).

#### Scenario: Sobrescribir consistente

- **WHEN** ya existe `.meta.toml` o MP4 destino
- **THEN** el mensaje dice `ya existe … ¿sobrescribir?` y el botón `Sobrescribir`, nunca `pisar` ni `force` crudo.

#### Scenario: Título válido sugerido

- **WHEN** se genera metadata para `2026-12-06_recopilacion_caida-del-puente`
- **THEN** el título sugerido es `[RECOPILACIÓN] Caída Del Puente | Otro Server` (2–4 palabras, sin slug con guiones ni palabras como `difusa`, `overwrite`, `VLM`).
