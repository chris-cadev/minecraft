# www-donations Specification

## Purpose

Permite aportar al costo del server mediante un botón que redirecciona a Stripe, sin exponer datos bancarios y sin bloquear el acceso a quien no dona.

## Requirements

### Requirement: Botón donar redirecciona a Stripe
The system SHALL render un botón Donar cuya URL es exactamente `STRIPE_DONATE_URL` cuando está configurada, abriendo el checkout de Stripe fuera del sitio.

#### Scenario: URL configurada muestra botón
- **WHEN** `STRIPE_DONATE_URL` contiene un Payment Link válido y un visitante abre el landing
- **THEN** el sistema muestra el botón Donar con `href` igual a esa URL, `target="_blank"` y `rel="noopener"`.

#### Scenario: Botón funciona sin JavaScript
- **WHEN** un visitante con JavaScript desactivado activa el botón Donar
- **THEN** el navegador navega al Payment Link de Stripe sin error en el sitio.

#### Scenario: Sin secretos en el cliente
- **WHEN** se inspecciona el HTML/JS servido del landing
- **THEN** no aparece ninguna llave secreta de Stripe, solo la URL pública del Payment Link.

### Requirement: Estado vacío sin URL
The system SHALL ocultar el botón Donar y mantener la página operativa cuando `STRIPE_DONATE_URL` está vacía o ausente.

#### Scenario: Sin URL no hay botón
- **WHEN** `STRIPE_DONATE_URL` está vacía y un visitante abre el landing
- **THEN** el sistema no muestra ningún botón Donar y la página responde 200 con el resto del contenido intacto.

### Requirement: Etiqueta de meta y mes
The system SHALL mostrar la etiqueta de meta mensual (`DONACIONES_META`, default 120) y mes (`DONACIONES_MES`, default mes en curso) junto al botón, sin calcular recaudado.

#### Scenario: Meta por defecto
- **WHEN** `DONACIONES_META` no está definida y el botón es visible
- **THEN** el sistema muestra la meta como `$120`.

#### Scenario: Mes por defecto
- **WHEN** `DONACIONES_MES` no está definida
- **THEN** el sistema etiqueta el mes en curso en formato `YYYY-MM`.

### Requirement: Entradas mínimas en el landing
The system SHALL exponer la opción de donar desde el Hero y desde una sección mínima con ancla propia, sin alterar la navegación existente.

#### Scenario: Hero enlaza a donar
- **WHEN** un visitante abre el Hero
- **THEN** existe un link secundario visible `Apoyar el server` que apunta al ancla de la sección donar.

#### Scenario: Navegación existente intacta
- **WHEN** un visitante usa los links Empezar, Servidores, Discord o Whitelist
- **THEN** todos siguen funcionando y el orden y jerarquía de encabezados no cambia.

### Requirement: Carácter voluntario y EULA
The system SHALL declarar junto al botón que el aporte es voluntario, sin ventajas en juego, y que el sitio no es oficial de Mojang.

#### Scenario: Nota visible
- **WHEN** un visitante ve la sección donar
- **THEN** el sistema muestra `Voluntario, sin ventajas en juego.` y `No afiliado a Mojang / Microsoft.`.

#### Scenario: Acceso igual sin donar
- **WHEN** un visitante nunca dona
- **THEN** puede pedir whitelist y jugar con las mismas reglas, sin bloqueos ni peajes.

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
