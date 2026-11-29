# Proposal

## Why

La sección donar solo muestra meta y mes: sin nombres, sin montos y sin caras no hay prueba social ni urgencia, y el registro manual en el Dashboard no escala. Conectar cada aporte a su donador permite mostrar la barra y agradecer en público.

## What Changes

- Formulario previo al pago en la sección donar: nick (acepta Bedrock con espacios), mensaje corto opcional (80 car) y checkbox de visibilidad; crea un intento `pending` en SQLite y redirige 303 al Payment Link con `?client_reference_id={token}` (sin JS funciona, igual que la whitelist).
- Token opaco por intento (no el nick crudo): Stripe lo graba en la Checkout Session y lo muestra en el Dashboard; el nick real vive solo en nuestra DB (los gamertag con espacios se romperían en `client_reference_id`).
- Webhook `POST /api/stripe/webhook` con verificación de firma: `checkout.session.completed` marca `paid`, `async_payment_succeeded` confirma OXXO/SPEI diferidos; idempotencia por `stripe_session_id` UNIQUE.
- Barra mensual pública: `recaudado / meta` con estados vacío/parcial/cubierto, lista de hasta 10 donadores recientes (`nick + monto opt-in + mensaje + fecha`) y caras vía Minotar/skinrender por username (sin UUID, sin key, con fallback Steve/Alex y `lazy`).
- Panel admin: registrar intentos manuales viendo el Dashboard, curar mensajes y ocultar donadores; reutiliza el patrón de whitelist (SSR lee, admin escribe).
- Sin pay-to-win (solo rol/agradecimiento, EULA intacta) y sin guardar apellidos, contactos ni datos bancarios.

## Capabilities

### New Capabilities
- `donations`: intentos de donación por donador, conciliación con Stripe (token + webhook) y barra pública mensual con avatares.

### Modified Capabilities

## Impact

- Afecta: nuevo `Donaciones.astro` (o evolución de `Donar.astro`), `lib/donaciones.ts` (suma/listado por mes), nueva tabla `donations` en `lib/db.ts`, endpoint intento + webhook, admin (lista/curado), `.env` (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`), compose (passthrough), Cloudflare (único ingress del webhook).
- No afecta: whitelist, chat, stream, env existente (`STRIPE_DONATE_URL`, `DONACIONES_META/MES` se reutilizan).
- Riesgo principal: secretos en servidor y pagos OXXO/SPEI pendientes días; se mitiga con firma, idempotencia y estado `pending` hasta confirmación.
