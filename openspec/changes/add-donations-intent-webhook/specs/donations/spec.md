# Spec Delta

## Purpose

Conecta cada aporte con su donador (link por intento + rastro en Stripe) para mostrar barra mensual, nombres y caras sin trabajo manual ni datos sensibles.

## ADDED Requirements

### Requirement: Intento por donador con redirect a Stripe
The system SHALL crear un intento `pending` con token opaco desde nick, mensaje opcional y visibilidad, y redirigir 303 al Payment Link con `?client_reference_id={token}`, funcionando sin JavaScript.

#### Scenario: Donador crea intento y sale a pagar
- **WHEN** un visitante envía nick, mensaje de hasta 80 caracteres y visibilidad
- **THEN** el sistema guarda el intento `pending` y responde 303 al Payment Link con el token como `client_reference_id`

#### Scenario: Gamertag con espacios no se rompe
- **WHEN** el nick contiene espacios (Bedrock)
- **THEN** el intento se guarda tal cual y el token enviado a Stripe usa solo caracteres válidos

#### Scenario: Sin JavaScript funciona
- **WHEN** un visitante sin JavaScript envía el formulario
- **THEN** el navegador navega al checkout de Stripe sin error en el sitio

### Requirement: Conciliación por webhook con idempotencia
The system SHALL marcar `paid` solo ante eventos Stripe verificados (`checkout.session.completed`, más `async_payment_succeeded` para OXXO/SPEI), verificando firma e ignorando duplicados por `stripe_session_id`.

#### Scenario: Tarjeta pagada marca paid una sola vez
- **WHEN** Stripe envía `checkout.session.completed` con firma válida y `payment_status=paid`
- **THEN** la fila del token pasa a `paid` y un reintento del mismo evento no duplica nada

#### Scenario: OXXO espera confirmación diferida
- **WHEN** el pago es OXXO y solo existe el evento inicial sin fondos
- **THEN** la fila sigue `pending` y no suma a la barra hasta `async_payment_succeeded`

#### Scenario: Firma inválida no escribe
- **WHEN** el webhook recibe firma inválida o evento desconocido
- **THEN** responde 400 y no modifica ninguna fila

### Requirement: Barra mensual pública con opt-in
The system SHALL mostrar `recaudado / meta` del mes con estados vacío, parcial y cubierto, más hasta 10 donadores recientes (`nick`, monto solo con permiso, mensaje, fecha), sin apellidos ni contactos.

#### Scenario: Mes vacío invita al primero
- **WHEN** no hay donaciones `paid` visibles del mes
- **THEN** la barra muestra `$0 de $150 (0 de 3 apoyos)` y el mensaje de ser el primero

#### Scenario: Monto oculto sin permiso
- **WHEN** el donador no autorizó monto público
- **THEN** la lista muestra `nick + donó`, sin cifra

#### Scenario: Pendientes nunca son públicos
- **WHEN** existen intentos `pending`
- **THEN** la barra y la lista los excluyen por completo

### Requirement: Caras por username con fallback
The system SHALL render la cara de cada donador desde su nick vía API sin key, con imagen alternativa por defecto, tamaño fijo y carga diferida.

#### Scenario: Donador con skin muestra su cara
- **WHEN** la barra lista un nick con skin
- **THEN** se muestra su cara con dimensiones fijas y `loading="lazy"`

#### Scenario: Nick sin skin no rompe la barra
- **WHEN** el nick no tiene skin o la API falla
- **THEN** se muestra la cara por defecto (Steve/Alex) y el resto de la barra sigue intacta

### Requirement: Registro y curaduría en admin
The system SHALL permitir registrar intentos manuales viendo el Dashboard (token visible para corroborar), ocultar donadores y moderar mensajes, reutilizando el patrón whitelist (público solo lee, admin escribe).

#### Scenario: Admin registra un OXXO visto en Dashboard
- **WHEN** un pago aparece en el Dashboard con `client_reference_id=token`
- **THEN** el admin lo marca `paid` y aparece en la barra del mes

#### Scenario: Mensaje ofensivo se oculta
- **WHEN** el admin oculta una donación
- **THEN** desaparece de la lista pública pero el monto sigue sumando si fue pagado
