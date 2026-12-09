# Spec Delta

## ADDED Requirements

### Requirement: Beginner prerequisites include Discord
The system SHALL list a Discord account among the hero "¿Qué necesitas?" prerequisites so a first-time reader learns, before Paso 1, that the version announcement and the access notice both arrive through Discord; the displayed item count SHALL match the list.

#### Scenario: Discord appears in the checklist
- **WHEN** a visitor views the hero prerequisites list
- **THEN** the list includes a Spanish item naming Discord as needed for avisos and the count label matches the number of items shown

#### Scenario: No orphan Discord dependency before Paso 1
- **WHEN** a first-time reader reaches Paso 1 and reads "elige la última estable que anunciamos en Discord"
- **THEN** the reader has already seen Discord in the prerequisites list above

### Requirement: Java stays conditional in Paso 1
The system SHALL NOT offer a Java download as a primary choice in Paso 1; the adoptium link SHALL appear only inside the conditional "¿Y Java? Solo en estos casos" guidance, consistent with the copy that tells readers to touch Java only if the game asks.

#### Scenario: CTA cluster without Java button
- **WHEN** a visitor opens Paso 1 at desktop or mobile width
- **THEN** the choice cluster shows "Descargar Minecraft" and "Ver launchers gratis" but no "Descargar Java" button

#### Scenario: Java link still available where it is needed
- **WHEN** a reader reaches the conditional Java note and needs it
- **THEN** the note still contains the adoptium Temurin link and the same guidance text as before

### Requirement: Mobile anchor chips when header nav is hidden
The system SHALL render a row of in-page anchor chips below the hero whenever the header navigation links are hidden at narrow viewports, so the main destinations (cómo entrar, servidores, whitelist, discord, preguntas) remain reachable without scrolling or a JavaScript menu; at widths where the header nav is visible the chips SHALL be hidden.

#### Scenario: Chips visible on a phone
- **WHEN** a visitor opens the home page at 390px width
- **THEN** a chip row is visible below the hero and each chip's target section exists on the page with a matching id

#### Scenario: Chips hidden on desktop
- **WHEN** a visitor opens the home page at a width where the header nav links are visible
- **THEN** the chip row is not shown

#### Scenario: Chip tap targets
- **WHEN** a visitor taps a chip at 390px width
- **THEN** the tap target is at least 44px tall and the page scrolls to the target section

### Requirement: Tutorial capture payload budget
The system SHALL serve the tutorial step screenshots as compressed renditions totalling no more than 2 MB for the home page, with no single committed image over 500 KB, while keeping the full-resolution source screenshots versioned and recording the conversion command so each rendition is reproducible outside the repository.

#### Scenario: Compressed renditions served
- **WHEN** a visitor scrolls through all tutorial steps on the home page
- **THEN** every step screenshot displays and the total image bytes downloaded for the captures are 2 MB or less

#### Scenario: Renditions reproducible from sources
- **WHEN** a source screenshot is regenerated or lost
- **THEN** the recorded conversion command rebuilds the served rendition from the committed source at the same settings
