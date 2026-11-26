# Spec Delta

## ADDED Requirements

### Requirement: Tutorial demo video in step 0
The system SHALL render the step-0 demo of "¿Qué es esto que vamos a hacer?" as a silent WebM video inside the tutorial's placeholder figure, with a poster image, native playback controls, and a Spanish caption describing the actual footage. It SHALL NOT autoplay and SHALL NOT carry an audio track.

#### Scenario: Placeholder replaced by the demo
- **WHEN** a visitor opens the home page at desktop width
- **THEN** step 0 shows the demo video with its poster and a Spanish caption in place of the empty placeholder box, with no audio track and no automatic playback

#### Scenario: Visitor starts playback
- **WHEN** a visitor activates the video's play control
- **THEN** the video plays silently in place, without navigating away or opening a dialog

#### Scenario: Poster-first loading
- **WHEN** a visitor loads the page but never plays the demo
- **THEN** the browser downloads no video bytes beyond metadata, only the poster image

#### Scenario: Media failure degrades gracefully
- **WHEN** the video file fails to load or the browser cannot decode WebM/VP9
- **THEN** the figure still shows its poster and caption and the rest of the page renders unaffected

### Requirement: Gameplay cut in the beginner FAQ
The system SHALL show a short silent gameplay cut inside the FAQ entry "Nunca jugué, ¿me voy a perder?", presented alongside the existing YouTube dialog button without altering that dialog's behavior.

#### Scenario: Clip available in the FAQ entry
- **WHEN** a visitor expands the "Nunca jugué, ¿me voy a perder?" entry
- **THEN** the gameplay cut is shown with its poster next to the existing YouTube button

#### Scenario: Existing dialog unchanged
- **WHEN** a visitor activates "Ver: Minecraft para principiantes en YouTube"
- **THEN** the dialog opens and embeds the YouTube video exactly as specified by the FAQ beginner video requirement

### Requirement: Demo media payload budget
The system SHALL keep all committed demo media below 6 MB total, as silent WebM/VP9 files with JPEG posters, and SHALL record the ffmpeg command that produced them so the assets stay reproducible outside the repository.

#### Scenario: Committed payload within budget
- **WHEN** the demo assets are added to the repository
- **THEN** the two videos and their posters together stay under 6 MB, with no audio track in either file

#### Scenario: Assets reproducible from source
- **WHEN** the source clips change or are lost
- **THEN** the recorded ffmpeg command regenerates the committed WebM files at the same settings
