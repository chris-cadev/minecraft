# Spec Delta

## ADDED Requirements

### Requirement: Tutorial step 1 web slots show real screenshots
The two Paso 1 slots whose subject is a web page — Foto 1A (minecraft.net download) and Foto 1E (Temurin/Java download) — SHALL render a real screenshot image instead of the dashed placeholder box, with Spanish `alt` text and a caption describing what the image shows, regenerable by a repeatable script that writes the committed PNGs under `/capturas/`.

#### Scenario: Foto 1A shows the download page
- **WHEN** a visitor opens the home page and reaches Paso 1, path "Si compraste el juego"
- **THEN** the Foto 1A figure shows a screenshot of the official Minecraft download page with descriptive Spanish alt text and no dashed placeholder box

#### Scenario: Foto 1E shows the Java page
- **WHEN** a visitor reaches the "¿Y Java?" block of Paso 1
- **THEN** the Foto 1E figure shows a screenshot of the Temurin/Java download page with descriptive Spanish alt text

#### Scenario: Images load without layout shift
- **WHEN** a visitor scrolls the tutorial to these figures
- **THEN** each image is lazy-loaded and declares explicit intrinsic dimensions so the surrounding text does not jump while it loads

#### Scenario: Captures are reproducible
- **WHEN** a maintainer runs the documented capture command with network access
- **THEN** the script rewrites both PNGs at a fixed viewport and locale and exits non-zero if any capture fails

### Requirement: Tutorial step 2 renders the reusable whitelist form
Paso 2 SHALL render the whitelist form itself — the same fields, copy, validation and submission endpoint as the `#whitelist` section — as a second instance of a shared form component with its own DOM id prefix, instead of a screenshot of it. Submitting it SHALL follow the same flow as the main form: 400 with an error page preserving the values on invalid input, 303 to `/#confirmacion` with one new `pending` row on valid input.

#### Scenario: The form works in place
- **WHEN** a visitor fills the Paso 2 form with a valid nick and contact and activates "Pedir acceso"
- **THEN** it POSTs to `/api/whitelist` like the main form and lands on `/#confirmacion` with a single new `pending` row

#### Scenario: Invalid input shows the same errors
- **WHEN** a visitor submits the Paso 2 form with a nick that fails the pattern
- **THEN** the response is the same 400 error page with the Spanish message and the submitted values preserved

#### Scenario: Ids stay unique across both forms
- **WHEN** an assistive technology parses the home page while both forms are rendered
- **THEN** every `id` is unique and each label is associated with its own field, because the Paso 2 instance uses an id prefix

#### Scenario: The main section behaves exactly as before
- **WHEN** a visitor uses the `#whitelist` section or follows a `/#confirmacion` redirect after submitting either form
- **THEN** the section's field ids, error ids and confirmation block behave as they did before this change

### Requirement: Launcher and in-game slots keep their placeholders
The seven slots whose subject is the Minecraft launcher or the in-game UI — Foto 1B, 1C, 1D and Foto 3A, 3B, 3C, 3D — SHALL continue to render the dashed placeholder box with its Spanish caption ("Aquí irá foto…"), because they cannot be captured from a web source; no fabricated or mock image SHALL be placed in them by this workflow.

#### Scenario: Placeholder boxes remain for game-client slots
- **WHEN** a visitor reads Paso 1 and Paso 3 of the tutorial
- **THEN** each of Foto 1B, 1C, 1D, 3A, 3B, 3C and 3D still shows the dashed `.captura-marco` box with its original Spanish caption

#### Scenario: Filled slots and empty slots are distinguishable
- **WHEN** a visitor compares the filled slots with the pending ones
- **THEN** the filled slots show a photographic screenshot or the live form while the pending ones show the dashed box and the "Aquí irá foto" wording, so it is obvious which images are still missing
