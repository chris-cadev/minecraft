# Design

## Context

Ver `proposal.md` para el porqué. Estado actual: landing Astro SSR (`output: server`, adaptador `node standalone`), vars leídas por request (`SERVERS_JSON`, `TWITCH_CHANNEL`) con empty-state en español, servicio `www` público con `PUBLIC_ONLY=1` y `admin` interno tras Basic Auth compartiendo SQLite. Patrón a reutilizar: leer env en `index.astro` y pasar props a componentes; estilos por componente; mejora progresiva (link funciona sin JS). Restricción: ningún secreto en el cliente; el túnel Cloudflare es el único ingress.

## Goals / Non-Goals

**Goals:**
- Contrato env mínimo (`STRIPE_DONATE_URL`, `DONACIONES_META`, `DONACIONES_MES`) legible por request, con defaults y empty-state.
- Botón redirect a Payment Link con placement Hero + sección `<Donar />` mínima, accesible sin JS.
- Cero superficie nueva: sin tabla, sin webhook, sin llaves secretas en el repo.

**Non-Goals:**
- Barra con hover/nubecita, muro con avatares 3D, página detalle/tops (cambios 2/3).
- Webhook Stripe, Checkout Sessions, conciliación automática, compartir externo.

## Decisions

- **Payment Links fijos vs Checkout dinámico:** Links fijos. Sin código, sin `STRIPE_SECRET_KEY`, sin endpoint público que mantener. Alternativa Checkout + webhook descartada para este cambio: requiere firma, idempotencia y manejo de OXXO pendiente (5 días); se retoma cuando duela lo manual.
- **Shape env como strings planos:** `STRIPE_DONATE_URL=https://buy.stripe.com/...`, `DONACIONES_META=120`, `DONACIONES_MES=2026-12`. Validación: URL debe empezar con `https://buy.stripe.com/` o `https://donate.stripe.com/`; si no, se trata como vacía (sin botón). Alternativa JSON con varios montos descartada: un solo link con 2-3 precios configurados en Dashboard cubre $50/$100/$200 sin complicar el contrato.
- **Placement Hero + `<Donar />` mínima con `id="donar"`:** Hero lleva link tenue `Apoyar el server → #donar` (no toca nav sticky); la sección muestra título, etiqueta `Meta $___ · mes YYYY-MM`, botón y nota voluntaria/EULA. Alternativa solo-footer descartada: pierde descubrimiento; alternativa en header descartada: ensucia guía privada.
- **Lectura SSR por request en `index.astro`:** mismo patrón que `SERVERS_JSON` (import de `astro:env/server` en el frontmatter, props al componente). Las 3 vars van como `secret` opcionales en el schema de `astro.config.mjs` y degradan a empty-state si faltan.
- **Mismo `www`, sin servicio nuevo:** el botón es contenido estático por request; `admin` no cambia; compose solo hace passthrough de las 3 vars. La DB por dominio y el cache local quedan para el cambio del webhook.

## Risks / Trade-offs

- [URL caduca o mal copiada] → Mitigación: validación de prefijo + empty-state (sin botón, página 200); healthcheck existente no se rompe.
- [Donador paga OXXO y la barra futura no lo refleja] → Mitigación: este cambio no promete barra; la etiqueta es solo meta, no recaudado. El Dashboard Stripe es la fuente de verdad manual.
- [Fuga de URL a scrapers] → Mitigación: es URL pública por diseño (Payment Link); no contiene secretos. No publicar CLABE ni referencias OXXO en la web (solo por Discord DM).
- [Comisiones no cubiertas para $120 netos] → Mitigación: texto `comisiones aparte`; meta bruta sugerida ~$130 documentada en `.env.example`.
- [EULA Mojang] → Mitigación: nota `sin ventajas en juego` + `No afiliado a Mojang`; perks futuros limitados a rol Discord/nombre lobby (cambio 2/3).

## Migration Plan

1. Crear Payment Link(s) en Dashboard Stripe (producto `Apoyo server`, precios fijos, URL copiada).
2. Setear env en `.env` local y en compose labserv001 (`STRIPE_DONATE_URL`, `DONACIONES_META`, `DONACIONES_MES`); redeploy `www` (y `admin` no requiere cambios).
3. Verificar: con URL → botón visible y abre Stripe; sin URL → sin botón y 200.
4. Rollback: vaciar `STRIPE_DONATE_URL` y redeploy; el sitio vuelve al estado previo sin código.

## Open Questions

- Ninguna que bloquee specs o tareas. Montos exactos del Payment Link ($50/$100/$200 vs solo $100) se definen en Dashboard sin cambiar código.
