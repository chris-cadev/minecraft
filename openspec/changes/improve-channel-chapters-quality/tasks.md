# Tasks: improve-channel-chapters-quality

## 1. Prompt narrativo + referencia de beats

- [x] 1.1 Reescribir prompt VLM en `chapters.py`: objetivo miniatura de texto (narra + click + SEO español) con ejemplos bueno/malo del canal
- [x] 1.2 Versionar beats de referencia de Capturando Vacas (capítulos manuales) para comparación repetible
- [x] 1.3 Re-correr solo titulado sobre la detección existente y comparar cobertura de beats (enderman, cofres, terreno, cueva, corral, cruce)

## 2. Spec y verificación

- [x] 2.1 Verificar que ningún texto de spec/design pida no-redondez como criterio (solo propiedad emergente)
- [x] 2.2 `openspec validate` del change + prueba offline (`--check`, `--from-file`) sin regresiones
- [x] 2.3 Contexto general del video (`--about`) como pista para el VLM: `prefill` lo deriva del título/serie o lo recibe explícito; paso opcional en TUI `MetaGenForm`
- [x] 2.4 Auto-inferencia de contexto desde el nombre (`YYYY-MM-DD_serie_slug`) cuando no hay `--about`; el explícito gana; sin convención no se inventa nada

## 3. Cobertura y auditoría (iteración post-corrida real)

- [x] 3.1 Presión de cobertura: huecos ≥2.5×objetivo reciben su mejor pico real (swap, sale el más débil sin reabrir huecos); sin puntos calculados
- [x] 3.2 `--dump-scores FILE`: serie temporal de scores para auditar de dónde sale cada frontera

## 4. Titulado en dos pasadas + traza del contexto (iteración anti-literalidad)

- [x] 4.1 VLM describe frames y modelo de texto titula desde descripciones + contexto; ambas fases en traza
- [x] 4.2 Dedup programático: título exactamente duplicado → marcador para nvim
- [x] 4.3 `about` por defecto del título limpio en nombres legacy; TUI auto-graba traza (`<stem>.chapters-trace/`) y muestra su ruta

## 5. Ancla del juego en el contexto (vocabulario Minecraft, no genérico)

- [x] 5.1 `CHAPTERS_GAME` (default Minecraft): el contexto auto-inferido siempre lo incluye; el explícito del usuario manda tal cual
- [x] 5.2 Re-titular Explorando Minas y verificar vocabulario: 1ª persona consistente, antorcha/horno/hacha presentes; `caja` persiste en vez de `cofre` (pule nvim; documentado como límite)
