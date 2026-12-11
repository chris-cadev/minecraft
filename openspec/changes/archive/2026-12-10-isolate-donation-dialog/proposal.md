# Proposal

## Why

El form de donar vive inline junto al de whitelist con el mismo campo "Tu nick", y cada POST crea un intento `pending` nuevo sin dedupe (3x `Alo.alo` en el mismo segundo en labserv001). QA lo confundió con el acceso y el admin ve duplicados pendientes que nunca fueron pago.

## What Changes

- Sección `#donar` muestra solo barra, lista de donadores, transparencia y un único botón ("Donar $50 para {mes}"); el form (nick, mensaje, checkbox monto) vive en un `<dialog>` modal aparte.
- Sin JS: el botón es un link fallback a `/donar` (página con el mismo form POST) para no perder la donación.
- Con JS: `showModal()`, foco al primer campo, `Esc` cierra, foco vuelve al botón, backdrop no cierra por accidente en pago, `aria-labelledby` y scroll de fondo bloqueado.
- Reuso de llave de idempotencia: el GET genera `don_X` una vez; el reintento con la misma llave redirige al mismo `client_reference_id` sin crear otro intent.
- Errores de validación en español dentro del dialog (y en `/donar` sin JS), preservando nick/mensaje; éxito sigue siendo 303 a Stripe con el token.
- Human-error allowance: mensaje corto, monto visible por defecto, confirmación de monto antes de salir a Stripe, sin ventajas en juego.

## Capabilities

### New Capabilities

- `www-donations`: intake de donación separado en dialog con fallback sin JS, creación de intento idempotente y errores en español que preservan valores.

### Modified Capabilities

- `www-site`: la sección donar deja de renderizar el form inline y pasa a botón + dialog (paridad visual y responsive se mantienen, navegación por ancla intacta).

## Impact

- `www/src/components/Donar.astro` (botón + dialog + fallback), nueva ruta `/donar` sin JS, `www/src/pages/api/donaciones/intento.ts`, `www/src/lib/donaciones.ts` + `db.ts` (reuso de token por llave), `www/src/pages/admin/index.astro` (tabla sigue igual, menos duplicados).
- Sin cambios en webhook Stripe ni en barra pública (solo `paid` + visibles).
