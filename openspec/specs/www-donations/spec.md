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
