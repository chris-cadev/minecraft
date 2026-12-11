# Design

## Context

Ver `proposal.md`. Hoy `Donar.astro` renderiza barra + lista `paid` + form inline con `nick/mensaje`. `POST /api/donaciones/intento.ts` crea `don_<random>` por POST sin idempotencia (3x `Alo.alo` mismo segundo en prod). El precedente de dialog accesible ya existe: video FAQ en `www-site` (`showModal`, foco, fallback sin JS a YouTube).

## Goals / Non-Goals

- Goals: separar mentalmente donar de pedir acceso, un intento por intención, sin JS funcional vía `/donar`, foco y errores en español accesibles.
- Non-Goals: cambiar webhook Stripe, barra pública, montos o copy de transparencia; no tocar whitelist en este change.

## Decisions

- **`<dialog>` nativo + `showModal()`** sobre librería o drawer custom. Por qué: trampa de foco nativa, `Esc` gratis, estilos con `::backdrop`, Safari moderno OK, sin dependencia.
- **Backdrop no cierra, Cancelar sí** sobre click-outside cierra. Por qué: en pago un clic fuera no debe tirar nick/mensaje; HCI evita pérdida por error humano.
- **Fallback `/donar`** (ruta GET con mismo form POST) sobre `hidden` + JS-move. Por qué: sin JS el botón es `<a href="/donar">`, con JS se intercepta y abre dialog; el DOM no duplica nicks para lectores.
- **Reuso de token por llave**: el GET emite `__llave`; el POST hace `SELECT` por llave → si existe, redirige al mismo `client_reference_id`; si no, `INSERT` + guarda llave→token en transacción. Sobre generar token nuevo por reintento. Por qué: un solo checkout por intención, el Dashboard no se llena de `pending` gemelos.
- **Barra + lista fuera del dialog** sobre todo dentro. Por qué: prueba social visible sin abrir nada, dialog corto en móvil (nick, mensaje, monto, donar/cancelar).
- **Errores dentro del dialog** (`role=alert`, `aria-describedby`, foco al primer error) y en `/donar` con layout completo sin JS. Éxito siempre 303 a Stripe, nunca render directo.

## Risks / Trade-offs

- [Paso extra baja conversión] → botón con monto+mes explícito ("Donar $50 para diciembre") y lista visible como prueba social.
- [Safari `<dialog>` viejo sin `showModal`] → feature-detect: sin `showModal`, el botón navega a `/donar`.
- [Doble POST con llaves distintas (doble tab)] → aceptado como dos intenciones; el admin puede ocultar; no se bloquea duro para no castigar error humano.
- [Stripe abre 2 tabs si el usuario reabre] → la llave reusada apunta al mismo checkout; si ya expiró en Stripe, se crea uno nuevo y se marca el viejo como reemplazado.

## Migration Plan

1. Deploy: sección con botón + dialog + ruta `/donar`, endpoint con idempotencia compatible (sin llave = crea como hoy).
2. Smoke: `curl` doble POST misma llave → 1 fila + misma URL Stripe; inválido → error español con valores; sin JS → `/donar` 200 con estilos.
3. Limpieza opcional: marcar `pending` gemelos viejos como ocultos desde admin (manual, sin migración destructiva).
4. Rollback: volver a imagen anterior; intents creados con llave siguen válidos (token normal).

## Open Questions

- Ninguno que cambie specs o tareas. Copy final del botón y si backdrop lleva blur se afina en QA visual.
