# Spec Delta

## MODIFIED Requirements

### Requirement: Visual parity with the reference design
The system SHALL reproduce the reference visual system (color tokens, Silkscreen display + Inter body type, spacing rhythm, radii, card and button styles) and the full Spanish copy from `index.html` across all public sections, with rounded corners governed by the owned `--radio: 4px` token rather than the reference's radii — a documented deviation in the same class as the FAQ dialog.

#### Scenario: Public page matches reference
- **WHEN** a visitor opens the home page at desktop width
- **THEN** the system shows the reference header, hero, server cards, Discord, tutorial, rules, FAQ, and whitelist sections with matching layout and copy

#### Scenario: Responsive behavior preserved
- **WHEN** a visitor opens the site at 390px width
- **THEN** the system shows the same content stacked without horizontal overflow, matching the reference responsive behavior

#### Scenario: Radius token applies across the public surface
- **WHEN** a visitor views any rounded element on a public page — cards, buttons, form fields, `details`, media figures, dialogs
- **THEN** each renders at the 4px `--radio` token, while the admin surface keeps its own independent styling

### Requirement: Tutorial demo video in step 0
The system SHALL render the step-0 demo of "¿Qué es esto que vamos a hacer?" as a silent WebM video inside the tutorial's placeholder figure, with a poster image, a single click-to-play control covering the whole frame in place of native playback controls, and a Spanish caption describing the actual footage. It SHALL NOT autoplay, SHALL NOT carry an audio track, and SHALL NOT state the clip's duration anywhere.

#### Scenario: Placeholder replaced by the demo
- **WHEN** a visitor opens the home page at desktop width
- **THEN** step 0 shows the demo video with its poster and a Spanish caption in place of the empty placeholder box, with no audio track and no automatic playback

#### Scenario: Visitor starts playback
- **WHEN** a visitor activates the video's play control
- **THEN** the video plays silently in place, without navigating away or opening a dialog

#### Scenario: Clicking the frame toggles playback
- **WHEN** a visitor clicks anywhere on the video while it is paused or playing
- **THEN** playback starts or pauses in place and the control's accessible name changes between "Reproducir vídeo" and "Pausar vídeo"

#### Scenario: No duration is shown
- **WHEN** a visitor reads the player or its caption
- **THEN** neither the control nor the caption states how long the clip is

#### Scenario: Poster-first loading
- **WHEN** a visitor loads the page but never plays the demo
- **THEN** the browser downloads no video bytes beyond metadata, only the poster image

#### Scenario: Media failure degrades gracefully
- **WHEN** the video file fails to load or the browser cannot decode WebM/VP9
- **THEN** the figure still shows its poster and caption, the custom control is not applied, and the rest of the page renders unaffected

#### Scenario: Without JavaScript
- **WHEN** a visitor with JavaScript disabled loads the page
- **THEN** the video keeps the browser's native playback controls and remains playable

### Requirement: Gameplay cut in the beginner FAQ
The system SHALL show a short silent gameplay cut inside the FAQ entry "Nunca jugué, ¿me voy a perder?", using the same click-to-play control as the step-0 demo, and presented alongside the existing YouTube dialog button without altering that dialog's behavior.

#### Scenario: Clip available in the FAQ entry
- **WHEN** a visitor expands the "Nunca jugué, ¿me voy a perder?" entry
- **THEN** the gameplay cut is shown with its poster next to the existing YouTube button

#### Scenario: Same control as the step-0 demo
- **WHEN** a visitor clicks the FAQ clip's frame
- **THEN** it plays or pauses in place with the same control and accessible-name behavior as the step-0 demo

#### Scenario: Existing dialog unchanged
- **WHEN** a visitor activates "Ver: Minecraft para principiantes en YouTube"
- **THEN** the dialog opens and embeds the YouTube video exactly as specified by the FAQ beginner video requirement
