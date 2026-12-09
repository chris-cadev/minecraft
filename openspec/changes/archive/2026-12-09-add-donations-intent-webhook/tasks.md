# Tasks

## 1. Tabla donations y librería

- [x] 1.1 Crear tabla `donations` en `lib/db.ts` (token UNIQUE, nick, mes, montos, mensaje, visible, estado, stripe_session_id UNIQUE, fechas) con migración `IF NOT EXISTS` y verificar con `node --test` que crea y lista sin romper `requests`
- [x] 1.2 Implementar `createIntent`, `markPaid` idempotente y `sumMes`/`listMes` (solo `paid`+`visible`, límite 10) en `lib/donaciones.ts` y verificar con `node --test` suma por mes, filtro de visibles y no-duplicación por session id

## 2. Intento por donador y redirect

- [x] 2.1 Crear `POST /api/donaciones/intento` (nick con espacios, mensaje ≤80, visible; token aleatorio) con 303 al Payment Link + `?client_reference_id={token}` y verificar sin JS que el navegador llega al checkout y que nick con espacios no se mutila
- [x] 2.2 Añadir mini-formulario en la sección donar (nick, mensaje, visibilidad, CTA `Donar`) reutilizando estilos y verificar con `bun run build` y lectura en voz alta que el CTA sigue siendo `Pedir acceso`-neutral y accesible

## 3. Webhook Stripe

- [x] 3.1 Crear `POST /api/stripe/webhook` con verificación de firma (`STRIPE_WEBHOOK_SECRET`, raw body) que responde 400 sin escribir ante firma inválida y verificar con firma de prueba válida/inválida
- [x] 3.2 Marcar `paid` ante `checkout.session.completed` con `payment_status=paid` y confirmar OXXO/SPEI solo ante `async_payment_succeeded`, verificando que un pago pendiente no suma a la barra y que el reintento del evento no duplica
- [x] 3.3 Registrar `STRIPE_SECRET_KEY` y `STRIPE_WEBHOOK_SECRET` solo en env de servidor/compose (nunca al cliente) y verificar con grep que ningún secreto aparece en el HTML servido

## 4. Barra pública y avatares

- [x] 4.1 Renderizar barra mensual SSR (recaudado/meta, estados vacío/parcial/cubierto, lista máx 10 con nick, monto opt-in, mensaje, fecha) excluyendo `pending` y verificar cada estado con mes vacío, parcial y cubierto
- [x] 4.2 Mostrar cara por username (Minotar helm o skinrender face) con fallback Steve/Alex, tamaño fijo y `loading="lazy"`, y verificar que un nick sin skin y Bedrock con espacios no rompen la barra

## 5. Admin donaciones

- [x] 5.1 Listar intentos en `/admin/` con token, session id, monto y estado para corroborar contra el Dashboard y verificar que el token coincide con `client_reference_id`
- [x] 5.2 Permitir registrar manual (viendo Dashboard) y ocultar donación o mensaje, verificando que lo oculto sale de la lista pero el monto pagado sigue sumando

## 6. Docs y verificación global

- [x] 6.1 Documentar vars, Test-first con `4242…`, eventos escuchados y rollback (vaciar secrets) en `docs/STRIPE_SETUP.md` y verificar siguiendo la guía un pago test marca `paid`
- [x] 6.2 Pasar `openspec validate --strict`, `bun run build` en `www/`, greps de secretos en cliente y `git diff --stat` sin `lib/` ajeno ni CSS estructural fuera de la barra
