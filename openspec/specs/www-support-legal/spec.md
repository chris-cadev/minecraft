# www-support-legal Specification

## Purpose

Páginas informativas y legales estáticas del sitio público (ayuda, privacidad y términos) para que cualquier visita directa responda 200 en español con el mismo layout del sitio y sin depender de JavaScript.

## Requirements

### Requirement: Support page answers frequent problems
The system SHALL expose `GET /support` as a static Spanish help page covering how to join, whitelist status, plugin commands, Discord contact, and donations, with links back to the guide sections.

#### Scenario: Visitor opens the support page
- **WHEN** a visitor opens `/support`
- **THEN** the system returns 200 with a Spanish help page (single H1, sections per topic, links to `/#paso1`, `/#whitelist`, `/#discord`, `/plugins`) that renders fully without JavaScript

#### Scenario: Support page keeps no time promises
- **WHEN** a visitor reads the live/stream or contact sections of `/support`
- **THEN** the system states only live/offline states and the Discord channel, with no dates or times promised

### Requirement: Privacy policy discloses data handling
The system SHALL expose `GET /privacy-policy` as a static Spanish page stating which personal data is collected (whitelist form fields, IP, Stripe checkout data, Umami analytics), for what purpose, where it lives, and how to request correction or deletion.

#### Scenario: Visitor reads the privacy policy
- **WHEN** a visitor opens `/privacy-policy`
- **THEN** the system returns 200 with sections covering data collected, purpose, storage (SQLite `/data`, Stripe, Discord DMs), retention, and a contact path for correction/deletion requests

#### Scenario: Policy matches actual collection
- **WHEN** the site collects no bank data itself and analytics runs only when Umami env vars are set
- **THEN** the policy states that payments happen on Stripe (no card data on this site) and that analytics only runs when configured

### Requirement: Terms of service set server rules
The system SHALL expose `GET /terms-of-service` as a static Spanish page with the rules for this private friends server: whitelist requirement, conduct, ranks/permissions, no availability SLA, and the donation policy.

#### Scenario: Visitor reads the terms
- **WHEN** a visitor opens `/terms-of-service`
- **THEN** the system returns 200 with sections covering eligibility (private group + whitelist), conduct, admin moderation, availability without SLA, Mojang non-affiliation, and donations (voluntary, non-refundable except handling error)

### Requirement: Legal pages share site chrome and stay static
The system SHALL render all three pages with the shared `Base` layout plus `Header` and `Footer`, Spanish metadata, skip-link, and no client-side data fetching; Umami tracking applies via `Base` exactly like other public pages.

#### Scenario: Shared layout on each page
- **WHEN** a visitor opens `/support`, `/privacy-policy`, or `/terms-of-service`
- **THEN** the system shows the site header and footer, a Spanish title/description, and a skip-link to the content, with zero per-page scripts

#### Scenario: Unknown subpath stays 404
- **WHEN** a visitor opens a path like `/support/xyz` that is not a defined page
- **THEN** the system returns 404 rather than rendering a legal page
