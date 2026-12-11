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

El sistema SHALL detectar fronteras de capítulo en una única pasada sobre el video usando señales baratas (cambio visual, bajón de audio, tiempo desde el último corte, corte duro, energía de audio) fusionadas con lógica difusa, sin guardar frames ni correr múltiples análisis.

#### Scenario: Frontera en cambio con silencio

- **WHEN** hay cambio visual grande junto a bajón de audio
- **THEN** el score de frontera es alto en ese punto.

#### Scenario: Supresión de cortes pegados

- **WHEN** un candidato cae a menos del mínimo configurado del corte anterior
- **THEN** el sistema lo suprime aunque la señal sea fuerte.

#### Scenario: Hueco grande se cubre con pico real

- **WHEN** queda un hue before ≥2.5 veces el largo objetivo sin frontera
- **THEN** entra el mejor pico real dentro del hueco y sale el aceptado más débil que no reabra huecos; nunca puntos calculados.

### Requirement: Anclas EDL remapeadas

El sistema SHALL aceptar `--anchors EDL.json`, remapear cada inicio de keep de tiempo raw a tiempo de exports (`t_out = t_raw − cortado_antes`) con snap al siguiente keep si cae en un corte, e imponerlo como frontera garantizada que respeta las guardas igual que las demás.

#### Scenario: Remapeo de keep a exports

- **WHEN** el EDL marca un keep que empieza en raw `69.266s` con `2.5s` cortados antes
- **THEN** se emite un ancla en `66.766s` del exports, redondeada a segundo nativo.

#### Scenario: Sin EDL no cambia nada

- **WHEN** se corre sin `--anchors` o el EDL no existe o no trae keeps
- **THEN** el comportamiento es idéntico al actual (solo picos difusos).

### Requirement: Fronteras donde cambia lo que pasa

El sistema SHALL colocar cada frontera donde cambia el contenido del video (acción, lugar, actividad), detectado por picos de señal a precisión nativa de segundo. Lo que define calidad es el sentido narrativo, no la forma del número: un timestamp cerrado vale si ahí empieza algo; uno "orgánico" no sirve si cae a media caminata sin nada que decir. Las guardas solo descartan candidatas, nunca las mueven.

#### Scenario: Frontera con sentido narrativo

- **WHEN** el score máximo cae donde empieza una actividad nueva (p. ej. entrar a la cueva)
- **THEN** la frontera queda en ese segundo, sea cerrado o no.

#### Scenario: Guarda que no mueve

- **WHEN** una candidata viola el mínimo por capítulo
- **THEN** la descarta en vez de recorrerla al segundo válido más cercano.

### Requirement: Importe de capítulos existentes

El sistema SHALL aceptar `--from-txt ARCHIVO` con capítulos `MM:SS título` (p. ej. salida de yt-chapters) y usarlos en vez de detectarlos.

#### Scenario: Importar resumido de yt-chapters

- **WHEN** el usuario pasa `--from-txt youtube_chapters_resumido.txt`
- **THEN** esos capítulos y títulos se usan tal cual, normalizados a `MM:SS`/`H:MM:SS`.

### Requirement: Títulos narrativos, descriptivos y buscables

El sistema SHALL proponer por capítulo un título que describa lo que pasa, den ganas de verlo y matchee búsquedas en español (misma estrategia SEO de los tags del canal), usando VLM OpenAI-compatible sobre los frames de frontera (endpoint por variable de entorno). Sin backend disponible, deja marcador `[ESCRIBE AQUÍ ...]` para rellenar en nvim.

#### Scenario: Título con sentido

- **WHEN** el VLM titula un frame de cruce de vacas en bote
- **THEN** propone algo como `Cruzo el lago en bote con las vacas`, no `Juego en un entorno natural`.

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
