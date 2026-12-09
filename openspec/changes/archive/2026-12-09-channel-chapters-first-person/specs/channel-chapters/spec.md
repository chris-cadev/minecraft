# Spec Delta

## Purpose

Generar capítulos de YouTube (timestamps + títulos) desde el video elegido con costo mínimo, sin reverlo, donde cada capítulo tenga sentido narrativo, descriptivo y de búsqueda, en primera persona del presente, en el idioma configurado, con señales que discriminan de verdad y traza auditable de cada paso. Listos para inyectar al `.meta.toml` del flujo channel existente.

## ADDED Requirements

### Requirement: Capítulos en el timeline del video elegido

El sistema SHALL aceptar un archivo de video y devolver capítulos con timestamps relativos a ese video, sin distinguir ni remapear entre raw y exports.

#### Scenario: Timestamps del video dado

- **WHEN** el usuario corre `chapters VIDEO.mp4`
- **THEN** cada timestamp corresponde a ese archivo, el primero es `00:00`.

#### Scenario: Video corto sin capítulos

- **WHEN** el video dura menos de 3 veces el mínimo (`CHAPTERS_MIN_GAP`, default 90 segundos)
- **THEN** el sistema no genera capítulos e informa que no caben 3 capítulos del mínimo.

### Requirement: Autobalance por duración con guardas YouTube

El sistema SHALL derivar el número de capítulos solo desde la duración, garantizando primero `00:00`, mínimo 3 capítulos y mínimo por capítulo según `CHAPTERS_MIN_GAP` (default 30 segundos; YouTube exige ≥10). Sin flags de ajuste.

#### Scenario: Video de 15 minutos

- **WHEN** el video dura ~900 segundos
- **THEN** el sistema propone ~20 capítulos de ~45 segundos cada uno.

#### Scenario: Video de 60 segundos sin capítulos

- **WHEN** el video dura 60 segundos (menos de 3×30s)
- **THEN** el sistema no genera capítulos e informa que no caben 3 capítulos del mínimo.

### Requirement: Una sola pasada liviana con lógica difusa

El sistema SHALL detectar fronteras de capítulo en una única pasada sobre el video usando señales baratas (cambio visual, bajón de audio, tiempo desde el último corte) fusionadas con lógica difusa, sin guardar frames ni correr múltiples análisis.

#### Scenario: Frontera en cambio con silencio

- **WHEN** hay cambio visual grande junto a bajón de audio
- **THEN** el score de frontera es alto en ese punto.

#### Scenario: Supresión de cortes pegados

- **WHEN** un candidato cae a menos del mínimo configurado del corte anterior
- **THEN** el sistema lo suprime aunque la señal sea fuerte.

#### Scenario: Hueco grande se cubre con pico real

- **WHEN** queda un hueco ≥2.5 veces el largo objetivo sin frontera
- **THEN** entra el mejor pico real dentro del hueco y sale el aceptado más débil que no reabra huecos; nunca puntos calculados.

### Requirement: Señales relativas al video (anti-saturación)

El sistema SHALL normalizar la señal de cambio visual por percentiles de ese video (no por umbral fijo), de modo que "alto" signifique los cambios más grandes del video y la escala difusa se use entera; a igual score difuso, desempata por magnitud cruda, nunca por orden de llegada.

#### Scenario: Saturación rota en gameplay con movimiento

- **WHEN** se corre sobre Capturando Vacas (corrida base: 29% de muestras pegadas al techo 0.75)
- **THEN** la fracción saturada baja sustancialmente (~11%), las rachas empatadas quedan en ≤3s y las fronteras caen en picos distinguibles, no en múltiplos del gap.

#### Scenario: Desempate por magnitud, no por orden

- **WHEN** dos candidatas empatan en score difuso
- **THEN** se elige la de mayor cambio visual crudo, no la primera en tiempo.

### Requirement: Fronteras donde cambia lo que pasa

El sistema SHALL colocar cada frontera donde cambia el contenido del video (acción, lugar, actividad), detectado por picos de señal a precisión nativa de segundo. Lo que define calidad es el sentido narrativo, no la forma del número: un timestamp cerrado vale si ahí empieza algo; uno "orgánico" no sirve si cae a media caminata sin nada que decir. Las guardas solo descartan candidatas, nunca las mueven.

#### Scenario: Frontera con sentido narrativo

- **WHEN** el score máximo cae donde empieza una actividad nueva (p. ej. entrar a la cueva)
- **THEN** la frontera queda en ese segundo, sea cerrado o no.

#### Scenario: Guarda que no mueve

- **WHEN** una candidata viola el mínimo por capítulo
- **THEN** el sistema la descarta en vez de recorrerla al segundo válido más cercano.

### Requirement: Importe de capítulos existentes

El sistema SHALL aceptar `--from-txt ARCHIVO` con capítulos `MM:SS título` (p. ej. salida de yt-chapters) y usarlos en vez de detectarlos.

#### Scenario: Importar resumido de yt-chapters

- **WHEN** el usuario pasa `--from-txt youtube_chapters_resumido.txt`
- **THEN** esos capítulos y títulos se usan tal cual, normalizados a `MM:SS`/`H:MM:SS`.

### Requirement: Títulos narrativos, descriptivos y buscables

El sistema SHALL proponer por capítulo un título que describa lo que pasa, den ganas de verlo y matchee búsquedas en español (misma estrategia SEO de los tags del canal), usando VLM OpenAI-compatible sobre los frames de frontera (endpoint por variable de entorno). Sin backend disponible, deja marcador `[ESCRIBE AQUÍ ...]` para rellenar en nvim.

#### Scenario: Título con sentido

- **WHEN** el VLM titula un frame de cruce de vacas en bote
- **THEN** propone algo como `Cruzo el lago en bote con las vacas`, no `Vista del lago y el cielo`.

#### Scenario: Título con contexto general

- **WHEN** se provee contexto general del video (`--about "capturando vacas para el corral"`)
- **THEN** el VLM lo recibe como pista junto a los frames y los títulos lo reflejan.

#### Scenario: Titulado en dos pasadas

- **WHEN** el VLM titula N frames de frontera
- **THEN** primero los describe (visión) y después titula desde las descripciones + contexto (texto); ambas fases quedan en la traza.

#### Scenario: Duplicado exacto se marca

- **WHEN** dos capítulos terminan con el mismo título normalizado
- **THEN** el segundo queda como `[ESCRIBE AQUÍ ...]` para corrección manual en vez de subir repetidos.

#### Scenario: Traza automática desde la TUI

- **WHEN** se genera el `.meta.toml` con capítulos desde `channel:pick`
- **THEN** se guarda traza junto al video (`<stem>.chapters-trace/`) y la TUI muestra su ruta al terminar.

#### Scenario: Contexto auto-inferido del nombre

- **WHEN** no se pasa `--about` y el archivo sigue `YYYY-MM-DD_serie_slug`
- **THEN** el sistema infiere `"<Titulo> (<serie>)"` del nombre y lo usa como pista; `--about` explícito siempre gana.

#### Scenario: Sin backend VLM

- **WHEN** no hay endpoint VLM alcanzable
- **THEN** cada capítulo sale con timestamp real y título `[ESCRIBE AQUÍ ...]`, y `prefill --check` lo atora igual que otros marcadores.

### Requirement: Voz en primera persona del presente

El sistema SHALL titular en primera persona del presente, con verbo de acción al inicio, describiendo lo que hace el jugador en ese momento: legible, certero sobre la acción, sin clickbait. Prohibidos imperativos al espectador, infinitivos sueltos como título final, ganchos de curiosidad y paréntesis de promesa.

#### Scenario: Verbo de acción en primera persona

- **WHEN** el VLM titula un frame de cruce de vacas en bote
- **THEN** propone `Cruzo el lago en bote con las vacas`, no `Cruzar el lago` ni `Cruza el lago`.

#### Scenario: Sin clickbait

- **WHEN** el modelo propone un título con anzuelo (`No vas a creer...`, preguntas anzuelo, paréntesis de promesa)
- **THEN** el sistema lo rechaza en el prompt mismo: la instrucción exige describir la acción, no vender el clic.

#### Scenario: Coherencia con capítulos manuales

- **WHEN** se re-titula Capturando Vacas con esta voz
- **THEN** los títulos resultan del mismo registro que los manuales (`Reviso los cofres`, `Cruzo las plataformas`, `Las encierro`).

### Requirement: Idioma configurable de títulos y descripciones

El sistema SHALL titular y describir en el idioma de `CHAPTERS_LANG` (default `es` = español mexicano Tijuana casual, sin inglés; `en` = English). Valor no soportado cae a `es` con aviso en stderr. La traza anota el idioma usado.

#### Scenario: Español por defecto

- **WHEN** no hay `CHAPTERS_LANG` definido
- **THEN** descripciones y títulos salen en español, sin palabras en inglés.

#### Scenario: Valor no soportado

- **WHEN** `CHAPTERS_LANG` trae un idioma sin perfil (p. ej. `fr`)
- **THEN** el sistema usa `es`, avisa en stderr y lo anota en la traza.

### Requirement: Trazabilidad por corrida del LLM y sus artefactos

El sistema SHALL, cuando se pasa `--trace DIR`, guardar por corrida un directorio revisable con: `run.json` (entradas, parámetros efectivos y tiempos por paso), `scores.json` (serie temporal de scores), `frames/` (los N stills enviados al VLM), `vlm-request.json` (prompt + modelo + referencias a frames, sin imágenes inline), `vlm-response.txt` (respuesta cruda) y la salida final (`chapters.txt` y `chapters.json`). Sin `--trace` no escribe nada extra.

#### Scenario: Auditar un título malo

- **WHEN** un título sale genérico y existe traza de esa corrida
- **THEN** el usuario puede ver qué frame vio el modelo (`frames/`), qué prompt se envió (`vlm-request.json`, incluyendo idioma) y qué respondió (`vlm-response.txt`) sin re-correr nada.

#### Scenario: Traza sin secretos

- **WHEN** se guarda una traza con endpoint configurado por variables de entorno
- **THEN** ningún archivo de la traza contiene keys, tokens ni credenciales.

#### Scenario: Sin traza por defecto

- **WHEN** se corre sin `--trace`
- **THEN** el stdout es idéntico al actual y no se crea ningún archivo extra.

### Requirement: Inyección al sidecar existente

El sistema SHALL inyectar los capítulos al body del `.meta.toml` vía `prefill.py --write`, reemplazando las líneas de ejemplo sin alterar el resto del flujo (nvim, `--check`, `--from-file`).

#### Scenario: Generar sidecar con capítulos reales

- **WHEN** el usuario genera el `.meta.toml` con capítulos detectados o importados
- **THEN** el body trae gancho + resumen + capítulos reales + CTA + ficha, sin líneas `00:00` de ejemplo.

### Requirement: Evaluación contra beats narrativos

El sistema SHALL evaluarse comparando sus capítulos contra los beats narrativos de referencia (capítulos manuales del video: cofre, cueva, corral, cruce), no contra gaps ni redondez de timestamps.

#### Scenario: Cobertura de beats

- **WHEN** se corre sobre Capturando Vacas con sus capítulos manuales como referencia
- **THEN** el reporte indica qué beats cubre (enderman, cofres, terreno, cueva, corral, cruce) y cuáles pierde.
