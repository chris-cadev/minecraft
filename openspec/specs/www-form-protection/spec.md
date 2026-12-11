# www-form-protection Specification

## Purpose

Protege los POSTs públicos sin sesión contra spam, forja y duplicados accidentales, sin pedir JS ni captcha y manteniendo el tono en español.

## Requirements

### Requirement: Form firma temporal anti-forja
The system SHALL exigir un campo oculto `__firma` con timestamp y HMAC del secreto del servidor en cada POST público, y rechazar firmas ausentes, inválidas o expiradas (>2h) sin guardar nada.

#### Scenario: POST con firma válida pasa a validación
- **WHEN** un visitante envía el form con `__firma` vigente y firmada
- **THEN** el sistema continúa a la validación de campos y al guardado normal

#### Scenario: POST con firma vieja o forjada se rechaza
- **WHEN** un visitante envía `__firma` ausente, manipulada o con timestamp mayor a 2h
- **THEN** el sistema responde error en español con estilos, preserva valores y no guarda nada

### Requirement: Honeypot silencioso anti-bot
The system SHALL incluir un campo trampa invisible para humanos que los bots rellenan, y descartar esos envíos como si fueran éxito sin guardar ni avisar al bot.

#### Scenario: Bot rellena la trampa
- **WHEN** un POST trae la trampa con contenido
- **THEN** el sistema responde 303 a confirmación aparente sin crear fila

#### Scenario: Humano no ve la trampa
- **WHEN** un visitante con lector de pantalla o teclado tabula el form
- **THEN** el sistema no expone la trampa en el orden de foco ni la anuncia como requerida

### Requirement: Llave de idempotencia single-use
The system SHALL exigir `__llave` UUID por render, guardarla como usada al primer POST válido y tratar reintentos con la misma llave como éxito sin duplicar fila.

#### Scenario: Doble clic no duplica
- **WHEN** un visitante hace doble clic en Enviar con la misma `__llave`
- **THEN** el sistema crea una sola fila y ambas respuestas redirigen a confirmación

#### Scenario: Refresh tras éxito no duplica
- **WHEN** un visitante recarga tras el 303 de éxito
- **THEN** el sistema muestra la landing sin crear otra fila

#### Scenario: Llave expirada se renueva
- **WHEN** un visitante envía con `__llave` expirada o ya consumida tras recargar la página
- **THEN** el sistema muestra error recuperable en español con un form fresco y valores preservados
