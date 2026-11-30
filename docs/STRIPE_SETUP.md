# Configurar Stripe para donaciones (paso a paso)

Guía para dejar funcionando el botón de donar: cuenta → Payment Link →
métodos de pago → URL a `STRIPE_DONATE_URL`. Sin programar nada; todo es
en el Dashboard de Stripe. Para qué sirve cada variable y dónde se pone
en el server, ver «Donaciones vía Stripe» en `www/README.md`.

## 1. Crear y activar la cuenta

1. Entra a <https://dashboard.stripe.com/register> y crea la cuenta
   (correo + nombre). Activa la verificación en dos pasos.
2. El Dashboard pide **activar los pagos**: completa datos del negocio
   (puede ser persona física), representante (tu INE/pasaporte), y
   **cuenta bancaria para payouts**: tu **CLABE de 18 dígitos** (es la
   cuenta donde cae el dinero en MXN).
3. Stripe puede mandar un depósito de centavos para verificar la CLABE.
   Revisa tu banca y confirma el monto en el Dashboard.
4. En **Settings → Payouts** deja el calendario como está (diario
   automático es lo normal) y confirma que la moneda de payout es MXN.
5. Ojo con el interruptor **Test mode / Live** (arriba a la derecha):
   todo lo de abajo hazlo primero en **Test**, y repite el link en
   **Live** al final. Los links de prueba no cobran de verdad.

## 2. Activar métodos de pago (México)

1. Ve a **Settings → Payments → Payment methods**
   (<https://dashboard.stripe.com/settings/payments>).
2. Activa: **Cards** (tarjeta, ya viene), **OXXO** y **Bank transfers**
   (SPEI). OXXO puede requerir un clic extra de activación para
   cuentas de México.
3. Límites a saber: OXXO genera ficha de 5 días, máximo $10,000 por
   pago, se confirma al siguiente día hábil y **no admite reembolsos
   desde Stripe** (si alguien paga de más en OXXO, lo resuelves por
   fuera y lo registras a mano). SPEI cuesta tarifa plana (~$7 + IVA)
   y tampoco tiene contracargos.

## 3. Crear el Payment Link (primero en Test)

1. Ve a **Payment Links** → **+ New**
   (<https://dashboard.stripe.com/payment-links/create>).
2. **Add a new product**: nombre `Apoyo server`, 1–3 precios fijos
   (p. ej. $50 / $100 / $200 MXN, pago único — **no** suscripción).
3. Opciones recomendadas del link:
   - Permitir al cliente elegir monto: apagado (precios fijos = la
     etiqueta `meta` del sitio cuadra con lo que se cobra).
   - Pedir solo lo mínimo (correo para el recibo); nada de dirección.
   - Página de confirmación con mensaje de gracias.
4. **Create link** → te da una URL `https://buy.stripe.com/...` de
   **prueba**. Pruébala con la tarjeta de test `4242 4242 4242 4242`
   (cualquier fecha futura y CVC) y verifica que el pago aparece en
   el Dashboard en modo Test.
5. Repite los pasos 1–4 con el interruptor en **Live**. Esa URL Live
   es tu `STRIPE_DONATE_URL`.

## 4. Ajustes recomendados

- **Settings → Public details**: nombre reconocible + correo de
  contacto (sale en el checkout y en los recibos; la EULA de Mojang
  pide mostrar quién vende y cómo contactarlo).
- **Statement descriptor**: texto corto que verá el donador en su
  estado de cuenta (p. ej. `APOYO SERVER MC`).
- **Receipts**: activa el recibo por correo (es el comprobante del
  donador y tu historial de pagos).
- Idioma del checkout: se adapta solo al navegador del donador.

## 5. Conectar con el sitio

1. Pon la URL **Live** en `STRIPE_DONATE_URL` (local: `www/.env`;
   labserv001: env del compose) + redeploy de `www`.
2. Verifica: con URL → Hero muestra `Apoyar el server` y existe la
   sección `#donar`; sin URL → sin botón y página 200.
3. Guarda la URL de Test aparte para probar cambios sin tocar la real.

## 6. Operación mes a mes

- **Ver pagos**: Dashboard → Payments (filtra por mes). OXXO aparece
  como `pending` hasta que se confirma.
- **Payouts**: Dashboard → Payouts (cuándo y cuánto cayó a tu CLABE).
- **Comisiones** (MX + IVA): tarjeta ~3.6% + $3, OXXO ~4% + $3,
  SPEI ~$7 fijos. Por eso la meta es $150 bruto (3 apoyos de $50):
  ~$135 netos para cubrir ~$103 de luz.
- **Registrar donadores**: automático por webhook — el donador llena el
  form (nick + mensaje), el sitio crea el intento y Stripe devuelve el
  `client_reference_id` (token `don_...`). Corroboras buscando ese token
  en el Dashboard. Sin webhook (o pago al link directo viejo), el admin
  lo marca a mano en `/admin/` → Donaciones. La CLABE del server
  **nunca** se publica en la web.

## 6b. Webhook de conciliación (automático)

1. En el Dashboard ve a **Workbench → Webhooks → Create event
   destination** → tu cuenta → **Webhook endpoint**.
2. URL: `https://<tu-dominio>/api/stripe/webhook` (el túnel Cloudflare
   es el único ingress; en local prueba con Stripe CLI:
   `stripe listen --forward-to localhost:4321/api/stripe/webhook`).
3. Escucha solo estos eventos:
   - `checkout.session.completed` (tarjeta: marca `paid` si
     `payment_status=paid`)
   - `checkout.session.async_payment_succeeded` (confirma OXXO/SPEI
     días después; sin este evento lo diferido **no** suma)
4. Copia el **signing secret** (`whsec_...`) a `STRIPE_WEBHOOK_SECRET`
   (local: `www/.env`; labserv001: env del compose) + redeploy.
   Sin ese secreto el endpoint responde 503 y los intentos quedan
   `pending` para marcar a mano (fail-safe, la página sigue 200).
5. **Test-first con `4242…`**: en modo Test crea un Payment Link de
   prueba, dona $50 con la tarjeta `4242 4242 4242 4242`, y verifica en
   `/admin/` → Donaciones que la fila pasa a `paid` y que la barra del
   mes lo suma. Repite el evento (re-deliver en el Dashboard) y confirma
   que no duplica. Solo entonces repite los pasos 1–4 en **Live**.
6. **Rollback**: vacía `STRIPE_WEBHOOK_SECRET` (+ `STRIPE_SECRET_KEY`
   si se usa) y redeploy → el webhook deja de escribir y el admin
   vuelve a marcar a mano. Las filas `paid` se conservan.

## 7. Problemas comunes

- «El link no abre»: revisa que copiaste la URL Live completa y que
  empieza con `https://buy.stripe.com/` o `https://donate.stripe.com/`;
  cualquier otra cosa el sitio la trata como vacía (sin botón, a
  propósito).
- «No me aparece OXXO»: vuelve a Settings → Payment methods y
  actívalo para la cuenta Live (Test y Live se configuran por separado).
- «El dinero no llega»: revisa Payouts (calendario y CLABE) antes de
  asumir un fallo; SPEI/OXXO tardan más que la tarjeta.
- «Quiero cambiar montos»: edita el producto o crea otro link en el
  Dashboard, actualiza `STRIPE_DONATE_URL` y redeploy. No hay que
  tocar código.
