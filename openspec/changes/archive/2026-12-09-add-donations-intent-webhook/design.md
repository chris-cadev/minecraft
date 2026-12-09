# Design

## Context

Ver `proposal.md - Why`. Estado actual: `Donar.astro` solo etiqueta meta/mes desde env (`loadDonaciones`, sin recaudado); SQLite tiene `requests` + `chat_messages` sin tabla de donaciones; admin sigue el patrón whitelist (SSR público lee, admin escribe tras Basic Auth); `add-stripe-donate-button` dejó fuera barra, avatares y webhook a propósito. Restricción: ningún secreto en el cliente; Cloudflare es el único ingress.

## Goals / Non-Goals

**Goals:**
- Link por intento con token opaco + rastro en Stripe corroborable desde el Dashboard.
- Webhook idempotente con soporte de pagos diferidos (OXXO/SPEI).
- Barra mensual SSR + avatares por username sin key ni UUID.

**Non-Goals:**
- Suscripciones recurrentes (solo pagos únicos del Payment Link).
- Tops históricos, página detalle por donador, compartir en redes.
- Pay-to-win o perks en juego (EULA).

## Decisions

- **Token opaco por intento sobre nick crudo en `client_reference_id`:** el nick real (con espacios Bedrock) vive solo en SQLite; a Stripe viaja `don_{random}` válido y buscable en Dashboard. Alternativa nick-directo descartada: Stripe borra en silencio lo inválido y Bedrock se rompería.
- **Monto desde Stripe, no desde el form:** el form pide nick + mensaje + visibilidad; el monto llega en `amount_total` del webhook (precios fijos $50/100/200 del Link). Alternativa monto en form descartada: diverge del cobro real y el Link ya es fijo.
- **Webhook con firma + `stripe_session_id` UNIQUE:** verifica `whsec_`, solo `completed`/`async_payment_succeeded` con `payment_status=paid` escriben; reintentos y retorno a landing son no-ops. Alternativa polling con `sk_live` descartada: mismo secreto, más retraso, sin ventaja.
- **OXXO/SPEI quedan `pending` hasta `async_payment_succeeded`:** la barra solo suma `paid`. Alternativa sumar al completar checkout descartada: inflaría la meta con dinero aún no disponible.
- **Avatares SSR por username (Minotar helm / skinrender face):** sin lookup Mojang, funciona con gamertags; fallback Steve/Alex, `width/height` fijos + `lazy`. Alternativa Crafatar descartada: exige UUID y rechaza nombres.
- **Moderación post-hoc como el chat:** el mensaje sale si `visible=1`, admin puede ocultar (monto pagado sigue sumando). Alternativa pre-moderación descartada: frena el agradecimiento inmediato que pide la psicología de la barra.
- **Mismos secretos por env del compose:** `STRIPE_SECRET_KEY` (lectura de sesión) + `STRIPE_WEBHOOK_SECRET`; nunca al cliente. Admin de donaciones tras el Basic Auth existente.

## Risks / Trade-offs

- [Secret filtrado en logs o repo] → Mitigación: solo env del compose, nunca en `astro:env/client`, ni en HTML; verificar firma con raw body sin loguearlo.
- [Doble fulfillment webhook + landing] → Mitigación: `stripe_session_id` UNIQUE + chequeo `payment_status`; fulfillment una sola vez.
- [Token enumerable / spam de intentos] → Mitigación: token aleatorio largo, rate-limit básico por IP como la whitelist, `pending` viejos purgables.
- [Nombre cambiado después de donar] → Mitigación: se guarda el nick al momento del intento; no se re-resuelve.
- [Avatar rate-limit por username] → Mitigación: `lazy`, solo en la barra (máx 10), fallback inmediato.
- [Modo Test vs Live] → Mitigación: probar con `4242…` en Test primero; documentar que link Live cobra real.

## Migration Plan

1. Migrar SQLite: crear tabla `donations` (con `IF NOT EXISTS`, mismo `db.ts`).
2. Form intento + 303, webhook con firma, lectura SSR de barra; feature-flaggable por `STRIPE_WEBHOOK_SECRET` vacío (sin webhook, los intentos quedan `pending` y el admin los marca viendo el Dashboard).
3. Env en compose (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`), redeploy `www`; registrar endpoint en Dashboard Stripe (Test primero).
4. Pago test $50 → verificar fila `paid`, barra y avatar; luego Live.
5. Rollback: vaciar secrets + URL → vuelve al botón simple; filas `paid` se conservan.

## Open Questions

- Ninguna que cambie specs o breakdown: monto, moderación y Test-first quedaron decididos arriba.
