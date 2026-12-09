# donations Specification

## Purpose

Conecta cada aporte con su donador (link por intento + rastro en Stripe) para mostrar barra mensual, nombres y caras sin trabajo manual ni datos sensibles.

## Requirements

### Requirement: Intento por donador con redirect a Stripe
The system SHALL crear un intento `pending` con token opaco desde nick, mensaje opcional y visibilidad, y redirigir 303 al Payment Link con `?client_reference_id={token}`, funcionando sin JavaScript. El formulario público SHALL mostrar como único campo visible el nick; mensaje y visibilidad se envían con sus defaults (mensaje vacío, monto visible) o desde un control opcional plegable que no requiera JavaScript.

#### Scenario: Donador crea intento y sale a pagar
- **WHEN** un visitante envía nick, mensaje de hasta 80 caracteres y visibilidad
- **THEN** el sistema guarda el intento `pending` y responde 303 al Payment Link con el token como `client_reference_id`

#### Scenario: Gamertag con espacios no se rompe
- **WHEN** el nick contiene espacios (Bedrock)
- **THEN** el intento se guarda tal cual y el token enviado a Stripe usa solo caracteres válidos

#### Scenario: Sin JavaScript funciona
- **WHEN** un visitante sin JavaScript envía el formulario
- **THEN** el navegador navega al checkout de Stripe sin error en el sitio

#### Scenario: Camino feliz de un solo campo
- **WHEN** un visitante escribe solo su nick y activa el botón de donar sin abrir el control opcional
- **THEN** el intento se crea con mensaje vacío y monto marcado como visible, y el redirect a Stripe ocurre igual

#### Scenario: Opciones visibles bajo demanda sin JavaScript
- **WHEN** un visitante sin JavaScript expande el control opcional antes de enviar
- **THEN** puede editar el mensaje y la visibilidad del monto, y esos valores llegan al intento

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
The system SHALL mostrar `recaudado / meta` del mes (meta default 200) con estados vacío, parcial y cubierto, más una fila compacta con las caras de hasta 10 donadores recientes (monto solo con permiso) y el bloque de transparencia del mes. Sin apellidos, sin contactos; los mensajes y fechas de los donadores no se muestran en la sección pública.

#### Scenario: Mes vacío invita al primero
- **WHEN** no hay donaciones `paid` visibles del mes con la meta default
- **THEN** la barra muestra `$0 de $200 (0 de 4 apoyos)` y el mensaje de ser el primero

#### Scenario: Monto oculto sin permiso
- **WHEN** el donador no autorizó monto público
- **THEN** la fila muestra su cara sin cifra, con etiqueta accesible que comunica que donó

#### Scenario: Pendientes nunca son públicos
- **WHEN** existen intentos `pending`
- **THEN** la barra y la fila los excluyen por completo

#### Scenario: Mensajes y fechas quedan fuera de la portada
- **WHEN** los donadores del mes tienen mensajes registrados
- **THEN** la fila pública muestra solo caras y montos permitidos, y el mensaje sigue almacenado y visible para el admin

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

### Requirement: Donar section stays scannable
The system SHALL render la sección donar con, como máximo, cuatro unidades de texto antes del botón: kicker con mes, título, barra con estado y bloque de transparencia. Lo voluntario y la ausencia de ventajas en juego SHALL mencionarse exactamente una vez en toda la sección, y la opción de transferencia SHALL enlazarse una sola vez.

#### Scenario: Botón tras escaneo corto
- **WHEN** se parsea el HTML de la sección donar
- **THEN** entre el título y el botón hay a lo sumo la barra con su estado y un párrafo de transparencia, sin listas de confianza ni párrafos de ayuda duplicados

#### Scenario: Sin repeticiones
- **WHEN** un visitante lee la sección completa
- **THEN** la frase sobre ser voluntario y sin ventajas aparece una sola vez, y la mención a pedir datos por Discord para transferencia aparece una sola vez

### Requirement: Transparencia directa del destino del dinero
The system SHALL comunicar en el bloque de transparencia de la sección donar, en lenguaje directo y en dos frases como máximo, que el dinero paga la luz y el internet con los que el admin mantiene los servers prendidos 24/7, incluyendo que parte del apoyo sostiene al admin (sándwich), sin redacción de súplica.

#### Scenario: Destinos nombrados
- **WHEN** un visitante lee el bloque de transparencia
- **THEN** el texto nombra la luz, el internet y al admin que mantiene el server prendido, y la cifra de costos reales medidos sigue presente

#### Scenario: Tono directo, no súplica
- **WHEN** se revisa el copy de la sección donar
- **THEN** no hay frases de pedido de ayuda sin contraparte informativa (el texto dice qué compra el dinero, no pide por favor)
