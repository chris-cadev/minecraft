# Spec Delta

## ADDED Requirements

### Requirement: Tutorial step 3 slots show real screenshots

The three Paso 3 slots whose subject is the in-game UI — Foto 3A (main menu with Multiplayer), Foto 3B (Play Multiplayer with Add Server) and Foto 3C (Add Server address form) — SHALL render the real screenshots provided in the repository root instead of the dashed placeholder box, with Spanish `alt` text and a caption describing what the image shows. The published 3C image SHALL NOT expose the real tunnel address nor OS notifications (sanitized copy under `www/public/capturas/`).

#### Scenario: Foto 3A shows the main menu

- **WHEN** a visitor reads Paso 3 block "3A · Abre Multijugador"
- **THEN** the figure shows the Minecraft Java Edition main menu with the Multiplayer button highlighted, with descriptive Spanish alt text and no dashed placeholder box

#### Scenario: Foto 3B shows the Add Server button

- **WHEN** a visitor reads Paso 3 block "3B · Pulsa Añadir servidor"
- **THEN** the figure shows the Play Multiplayer screen with the Add Server button highlighted, with descriptive Spanish alt text

#### Scenario: Foto 3C shows the address form sanitized

- **WHEN** a visitor reads Paso 3 block "3C · Pega la dirección y guarda"
- **THEN** the figure shows the Add Server form with the address field and Done button highlighted, with descriptive Spanish alt text, without the OS "Screenshot saved" notification and without a real server address (example/difuminado)

#### Scenario: Images load without layout shift

- **WHEN** a visitor scrolls the tutorial to these figures
- **THEN** each image is lazy-loaded and declares explicit intrinsic dimensions (2534×1384) so the surrounding text does not jump while it loads

### Requirement: Remaining launcher and in-game slots keep their placeholders

The four slots still without a real photo — Foto 1B (launcher version), Foto 1C (free launcher install), Foto 1D (nick field) and Foto 3D (join/whitelist message) — SHALL continue to render the dashed placeholder box with its Spanish caption ("Aquí irá foto…"); no fabricated or mock image SHALL be placed in them by this change. This narrows the previous seven-slot placeholder scope (which also covered 3A/3B/3C) down to these four.

#### Scenario: Placeholder boxes remain for slots without photo

- **WHEN** a visitor reads Paso 1 (1B/1C/1D) and Paso 3 block 3D
- **THEN** each of those four figures still shows the dashed `.captura-marco` box with its original Spanish caption

#### Scenario: Filled slots and empty slots are distinguishable

- **WHEN** a visitor compares Paso 3A/3B/3C with the pending slots
- **THEN** the filled slots show a photographic screenshot while the pending ones show the dashed box and the "Aquí irá foto" wording
