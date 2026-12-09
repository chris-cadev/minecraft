# Spec Delta

## MODIFIED Requirements

### Requirement: Section and navigation parity
The system SHALL expose every reference section (empezar, servidores, discord, tutorial pasos, normas, preguntas, whitelist) with working in-page navigation and preserved heading hierarchy and skip-link. The site footer SHALL also link to the standalone pages `/support`, `/privacy-policy`, and `/terms-of-service`.

#### Scenario: Anchor navigation works
- **WHEN** a visitor clicks the Servidores nav link
- **THEN** the system scrolls to the servers section without a full page reload failure

#### Scenario: Heading hierarchy preserved
- **WHEN** an assistive technology parses any public page
- **THEN** the system presents one top-level heading followed by hierarchical section headings matching the reference order

#### Scenario: Footer links to support and legal pages
- **WHEN** a visitor reads the footer on any public page
- **THEN** the system shows links to `/support`, `/privacy-policy`, and `/terms-of-service` alongside the existing secondary links
