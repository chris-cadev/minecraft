# Spec Delta

## ADDED Requirements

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
