# Spec Delta

## Purpose

Separa la donación del acceso en la mente del usuario: la sección solo invita y el form vive en un dialog modal aparte, con el mismo flujo POST + Stripe pero sin duplicados ni confusión con la whitelist.

## ADDED Requirements

### Requirement: Donation intent via isolated dialog
The system SHALL presentar el form de donar (nick, mensaje opcional, checkbox monto) solo dentro de un `<dialog>` modal abierto desde el botón de la sección, con fallback sin JS a una página `/donar` con el mismo form.

#### Scenario: Open donation dialog
- **WHEN** a visitor activates "Donar $50 para {mes}"
- **THEN** the system opens a modal dialog with the donation form, moves focus to nick, and traps focus until close

#### Scenario: No-JS fallback page
- **WHEN** a visitor without JavaScript activates the donate control
- **THEN** the system navigates to `/donar` showing the same POST form with styles and Spanish labels

#### Scenario: Close returns focus safely
- **WHEN** a visitor closes the dialog via Esc or Cancelar
- **THEN** the system closes without creating any intent and returns focus to the activating button

### Requirement: Idempotent donation intent creation
The system SHALL crear un solo intento `pending` por llave de idempotencia y reusar su `client_reference_id` en reintentos, en vez de crear un token nuevo por POST.

#### Scenario: Double-click creates one intent
- **WHEN** a visitor double-clicks Donar with the same idempotency key
- **THEN** the system creates one `pending` row and both responses redirect to the same Stripe checkout URL

#### Scenario: Invalid donation shows Spanish error
- **WHEN** a visitor submits nick vacío o mensaje mayor a 80 caracteres
- **THEN** the system re-shows the dialog (or `/donar` sin JS) with styles, preserves nick/mensaje, announces the error with `role=alert`, and stores nothing

### Requirement: Donation dialog HCI separation
The system SHALL mantener barra de meta y lista de donadores fuera del dialog, etiquetar el botón con monto y mes, y confirmar el monto antes de salir a Stripe, sin prometer ventajas en juego.

#### Scenario: Section shows only invitation
- **WHEN** a visitor reads `#donar` sin abrir el dialog
- **THEN** the system shows meta, barra, lista `paid` + botón con monto y mes, sin inputs de nick visibles

#### Scenario: Screen-reader dialog semantics
- **WHEN** assistive technology opens the donation dialog
- **THEN** the system exposes `role=dialog`, `aria-modal`, `aria-labelledby`, and announces errors politely in Spanish
