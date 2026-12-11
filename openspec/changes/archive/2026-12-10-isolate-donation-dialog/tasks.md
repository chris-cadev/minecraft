# Tasks

## 1. Sección + dialog accesible

- [x] 1.1 Reescribir `Donar.astro` a botón + barra + lista fuera y form dentro de `<dialog>` (`aria-labelledby`, `aria-modal`, foco a nick, `Esc` cierra, foco vuelve al botón, backdrop no cierra); verificar con teclado + lector que foco entra/vuelve y `Esc` no crea intent.
- [x] 1.2 Fallback sin JS: botón como `<a href="/donar">` + nueva ruta `GET /donar` con mismo form POST y estilos; verificar con JS deshabilitado que donar lleva a `/donar` 200 y POSTea igual.
- [x] 1.3 Copy y HCI: botón "Donar $50 para {mesBonito}", mensaje de monto antes de Stripe, sin inputs de nick visibles fuera del dialog; verificar a 390px sin overflow y que `#donar` ya no se confunde con `#whitelist`.

## 2. Intento idempotente + errores en español

- [x] 2.1 Reusar `__llave` en `POST /api/donaciones/intento`: `SELECT` por llave → redirige al mismo `client_reference_id`, si no existe `INSERT` + guarda llave→token en transacción; verificar con doble `curl` misma llave que crea 1 fila y misma URL Stripe.
- [x] 2.2 Errores dentro del dialog y en `/donar` (nick vacío, mensaje >80, preserva valores, `role=alert`, foco al error, sin guardar); verificar que inválido sale con CSS y que válido ausente de llave se comporta como hoy (compatible).
- [x] 2.3 Actualizar `test/donaciones-flujo.test.mjs` + nuevo `test/donar-dialog.test.mjs` (dialog abre/cierra/foco, fallback `/donar`, idempotencia); verificar con `npm test` y `test:ui` en verde.

## 3. Integración y QA humano

- [ ] 3.1 QA Safari + Chrome: abrir/cerrar dialog, enviar válido (un `pending` + Stripe con `client_reference_id` correcto), doble-clic (un `pending`), inválido (error español con valores), sin JS (`/donar` funciona); verificar en labserv001 que no aparecen gemelos `pending` del mismo segundo.
- [ ] 3.2 Revisar admin Donaciones: gemelos viejos `Alo.alo` se ocultan manual si aplica, tabla muestra token/sesión/estado sin cambios; verificar que `paid` sigue sumando y `pending` no sale en barra pública.
