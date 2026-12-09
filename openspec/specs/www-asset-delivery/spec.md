# www-asset-delivery Specification

## Purpose

Governs how the site delivers its own static presentation assets — brand fonts and the brand mark — so the first paint downloads only what it renders and the page stays visually stable and identical while those assets load.

## Requirements

### Requirement: One file per face, no byte-identical duplicates
The system SHALL deliver each font family from a single file that covers every weight the stylesheets declare, rather than one file per weight. No two font files in the public payload SHALL be byte-identical under different names, and every declared numeric weight SHALL still render at that weight.

#### Scenario: Declared weights resolve from one request
- **WHEN** the home page loads with the body font declaring weights 400, 600, 700 and 800
- **THEN** the browser downloads exactly one body-font file and each of those four weights renders visually distinct, at the same sizes as before the change

#### Scenario: A duplicate font file is rejected
- **WHEN** a font file is added whose bytes match an already-served font file
- **THEN** the automated payload check fails and reports both paths

#### Scenario: Typeface identity preserved
- **WHEN** a visitor opens the home page at desktop width
- **THEN** the display and body typefaces match the reference design, so font consolidation is not a visual change

### Requirement: Font payload on the critical path stays within budget
The system SHALL keep the fonts a first-time visitor downloads for the public home page within a committed byte budget, and SHALL fail an automated check when the delivered font payload exceeds it. The budget applies to transferred font bytes on first load, not to files sitting unused in the repository.

#### Scenario: First-load font total within budget
- **WHEN** the home page is loaded fresh with an empty cache
- **THEN** the combined transferred size of all font files is within the committed budget (a majority reduction from the 207 KiB measured before this change)

#### Scenario: Budget regression blocked before deploy
- **WHEN** a change grows the first-load font payload past the budget
- **THEN** the automated check exits non-zero, naming the offending files and their sizes

### Requirement: First-viewport faces hinted early
The system SHALL declare the font files that render text in the first viewport as document-level fetch hints in the page head, fetched with the correct destination and cross-origin mode, so those faces are requested in parallel with the stylesheets instead of after them. The system SHALL NOT hint faces that first appear below the fold.

#### Scenario: Above-the-fold faces are hinted
- **WHEN** the public layout renders any page whose first viewport shows the display typeface and body copy
- **THEN** the document head carries a font fetch hint for each of those faces, and the fonts begin downloading before the stylesheets finish

#### Scenario: Below-the-fold faces stay unhinted
- **WHEN** a face is used only in content far below the first viewport
- **THEN** no fetch hint is emitted for it, so the hint budget is not spent on non-critical bytes

### Requirement: Layout stays stable across the font swap
The system SHALL keep the public home page's desktop cumulative layout shift at or below 0.1 when its own web fonts replace the fallback stack. The fallback stack SHALL be metrically close enough to the real faces that the swap does not reflow text blocks.

#### Scenario: Desktop audit passes the CLS threshold
- **WHEN** the home page is audited with Lighthouse at desktop preset with an empty cache
- **THEN** cumulative layout shift is at most 0.1 and no shift is attributed to the site's own font files

#### Scenario: Narrow viewport remains stable
- **WHEN** the same audit runs at the mobile viewport
- **THEN** cumulative layout shift stays at or below the 0.01 measured before this change

### Requirement: Brand mark delivered at display resolution
The system SHALL deliver the brand mark used in 32-pixel header slots at no more than twice its displayed box, preserving pixel-art edges rather than resampling them smoothly, and SHALL record the command that produced the served file so the asset stays reproducible outside the repository.

#### Scenario: Logo bytes match the slot
- **WHEN** a visitor loads a page showing the brand mark in the header
- **THEN** the delivered image is sized for a 32-pixel slot at up to 2× and is a small fraction of the 14 KiB previously served for a 480×432 source

#### Scenario: Pixel edges stay crisp
- **WHEN** the mark renders at its displayed size
- **THEN** edges remain hard as before, with no visible smoothing artefacts

#### Scenario: Asset reproducible from source
- **WHEN** the source artwork changes or the served file is lost
- **THEN** the recorded command regenerates the delivered file at the same settings
