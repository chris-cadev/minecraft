# www-videos Specification

## Purpose

Dar a los jugadores una base de videos del server dentro del sitio: teaser en la portada y página scrolleable con todos los tutoriales, con embeds que no rastrean hasta que se reproducen.

## Requirements

### Requirement: Catálogo versionado de videos
The system SHALL expose an ordered catalog of channel videos with stable id, YouTube id, Spanish title and description, newest first.

#### Scenario: Catálogo inicial con dos videos
- **WHEN** a visitor opens the data source for videos
- **THEN** the system lists `capturando-vacas` pointing at YouTube `Or7F8pXlktk` (gameplay capturando vacas) followed by `random-teleport` pointing at YouTube `8TmdAAy27d0` with a Spanish title about `/rtp`, newest first

#### Scenario: Agregar un video nuevo
- **WHEN** an editor adds a new entry at the top of the catalog
- **THEN** the system shows it first in both the teaser and the full page without code changes elsewhere

### Requirement: Teaser de videos en la portada
The system SHALL render a `Videos del server` section on the home page showing the newest video with its title, description and playback, plus a link to the full page.

#### Scenario: Portada muestra lo último
- **WHEN** a visitor scrolls the home page past the tutorial
- **THEN** the system shows the `Videos del server` section with the newest video playable in place and a `Ver todos los videos` link to `/videos`

#### Scenario: Sin JavaScript el teaser no atrapa
- **WHEN** a visitor with JavaScript disabled sees the teaser
- **THEN** the system shows a plain link to watch the video on YouTube instead of an inert player

### Requirement: Página scrolleable de videos
The system SHALL render `/videos` as a scrollable Spanish page listing every catalog video in order, each with title, description and playback, using the site chrome.

#### Scenario: Lista completa navegable
- **WHEN** a visitor opens `/videos`
- **THEN** the system shows one article per catalog video in newest-first order with playable embeds and a back link to the guide

#### Scenario: Página enlazada desde la portada
- **WHEN** a visitor activates `Ver todos los videos` in the teaser or the `Videos` nav link
- **THEN** the system navigates to `/videos` without breaking existing anchors

### Requirement: Embed YouTube con mejora progresiva
The system SHALL render each video as a facade (thumbnail + play button + link) and create the `youtube-nocookie` iframe only after explicit user activation, stopping third-party load until then.

#### Scenario: Clic carga el reproductor
- **WHEN** a visitor activates the play button on a video facade
- **THEN** the system replaces the facade with the YouTube-nocookie iframe autoplaying that video

#### Scenario: Sin JS queda el enlace
- **WHEN** a visitor has JavaScript disabled
- **THEN** the system keeps the plain `youtu.be` link and thumbnail alt text, with no iframe in the markup

#### Scenario: Accesibilidad del reproductor
- **WHEN** assistive technology parses a video facade
- **THEN** the system exposes a named button (`Ver <título> en video`) and a heading per video, preserving focus order

### Requirement: El reproductor llena el marco tras el clic
The system SHALL render the YouTube iframe filling the full 16/9 facade frame once playback starts, with no default-size box visible.

#### Scenario: Clic llena el marco
- **WHEN** a visitor activates the play control on a video facade
- **THEN** the system shows the player at the same width and height as the facade frame (16/9), not as a small default-size box

#### Scenario: Tamaño estable en todos los videos
- **WHEN** a visitor plays any video on `/videos` or the home teaser
- **THEN** each player fills its own frame regardless of how many videos the page lists

#### Scenario: Sin JS no hay marco roto
- **WHEN** a visitor has JavaScript disabled
- **THEN** the system keeps showing only the link with its thumbnail, with no empty or collapsed player frame
