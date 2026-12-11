# Proposal

## Why

El form de whitelist pierde todo el CSS cuando la validación falla (400 vía `AstroContainer` sin manifiesto) y acepta reenvíos ilimitados sin protección anti-spam ni anti-duplicados. QA lo vio en Safari como "solo HTML" y la DB de labserv001 quedó en 0 solicitudes guardadas.

## What Changes

- Error de whitelist con PRG: el POST inválido hace 303 a `/?error=...#whitelist` y el GET renderiza errores en español con el pipeline normal (con CSS), preservando valores.
- Llave anti-spam `__firma` (HMAC + timestamp 2h, stateless) + honeypot silencioso en ambos forms de la landing (sección y Paso 2 del tutorial).
- Llave de idempotencia `__llave` (UUID por render, tabla `form_keys`, single-use con TTL) para que doble-clic / refresh no duplique solicitudes.
- Origin check para `/api/*` una vez fijo `mc.chrislabs.net` (`checkOrigin: true` + dominios permitidos) sin romper túnel dinámico en dev.
- Rate limit suave por IP real (`CF-Connecting-IP` con fallback a `clientAddress`) + corrección de IP guardada tras Cloudflare.
- Token CSRF firmado para acciones admin (`/api/admin/*`) + chequeo Origin/Referer en `middleware.ts`.
- Human-error allowance: mensajes en español por campo, `aria-describedby`/`role=alert`, foco al primer error, confirmación `#confirmacion` solo en éxito real.

## Capabilities

### New Capabilities

- `www-form-protection`: firma temporal, honeypot e idempotencia single-use para POSTs públicos sin sesión, con TTL y limpieza.
- `www-admin-csrf`: token CSRF firmado + verificación de origen para acciones del panel admin con Basic Auth.

### Modified Capabilities

- `www-whitelist`: el comportamiento de error pasa de 400 directo a PRG con estilos, preservación de valores e idempotencia; el éxito sigue siendo 303 a `#confirmacion` sin duplicar.

## Impact

- `www/src/pages/api/whitelist.ts`, `WhitelistFormCard.astro`, `WhitelistForm.astro`, `SolicitudPagina.astro` (o su reemplazo por query), `src/lib/db.ts` (tabla `form_keys` + IP real), `src/middleware.ts`, `astro.config.mjs`, `src/pages/admin/*` y endpoints `/api/admin/*`.
- Sin JS sigue funcionando (forms POST normales); sin cambios visuales salvo errores ahora con CSS.
